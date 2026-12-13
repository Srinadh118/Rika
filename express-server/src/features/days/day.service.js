const User = require('../auth/user.model');
const Tracker = require('../trackers/tracker.model');
const Day = require('./day.model');
const { isDateKey, dateKeyInTimeZone, getWeekStart, weekDates, weekday } = require('../../utils/dates');

const SKIP_REASONS = ['sick', 'busy', 'away', 'no_reason'];

async function getUserProfile(userId) {
  const user = await User.findById(userId).select('profile');
  if (!user) throw Object.assign(new Error('Account not found'), { status: 404 });
  const profile = user.profile && typeof user.profile.toObject === 'function' ? user.profile.toObject() : (user.profile || {});
  const timezone = profile.timezone || 'UTC';
  return { weekStartsOn: profile.weekStartsOn ?? 1, timezone, today: dateKeyInTimeZone(new Date(), timezone) };
}

function validateDate(date) {
  if (!isDateKey(date)) throw Object.assign(new Error('date must use YYYY-MM-DD format'), { status: 400 });
}

function canEdit(date, profile) {
  const start = getWeekStart(profile.today, profile.weekStartsOn);
  if (date < start || date > profile.today) {
    throw Object.assign(new Error('Only days in the current week, up to today, can be changed'), { status: 403 });
  }
}

async function buildDay(userId, date, profile, persist = true) {
  let day = await Day.findOne({ user: userId, date });
  const weekStart = getWeekStart(profile.today, profile.weekStartsOn);
  if (!day && persist && date >= weekStart && date <= profile.today) {
    const trackers = await Tracker.find({ user: userId, archivedAt: null, daysOfWeek: weekday(date) }).sort({ sortOrder: 1, createdAt: 1 });
    const slots = trackers.map((tracker) => ({ trackerId: tracker._id, name: tracker.name, type: tracker.type, state: date < profile.today ? 'unlogged' : 'unseen' }));
    try { day = await Day.create({ user: userId, date, slots }); }
    catch (error) {
      if (error.code !== 11000) throw error;
      day = await Day.findOne({ user: userId, date });
    }
  }
  if (!day) return { user: userId, date, slots: [], notes: [], createdAt: null, updatedAt: null };
  if (date < profile.today) {
    let changed = false;
    for (const slot of day.slots) {
      if (slot.entries.length === 0 && !slot.resolution && ['unseen', 'acknowledged'].includes(slot.state)) {
        slot.state = 'unlogged';
        changed = true;
      }
    }
    if (changed) await day.save();
  }
  return day;
}

function serializeDay(day, isToday) {
  const plain = typeof day.toObject === 'function' ? day.toObject() : day;
  const slots = plain.slots.map((slot) => ({
    trackerId: String(slot.trackerId), name: slot.name, type: slot.type, state: slot.state,
    resolution: slot.resolution || null, skipReason: slot.skipReason || null,
    acknowledgedAt: slot.acknowledgedAt || null,
    entries: slot.entries.map((entry) => ({ entryId: entry.entryId, deviceId: entry.deviceId || null, value: entry.value, loggedAt: entry.loggedAt })),
    needsReview: slot.entries.length > 1 && !slot.collisionResolution,
    collisionResolution: slot.collisionResolution || null,
  }));
  const notes = plain.notes.map((note) => ({ noteId: note.noteId, text: note.text, loggedAt: note.loggedAt }));
  const questionSlot = isToday ? slots.find((slot) => slot.state === 'unseen') || null : null;
  return {
    date: plain.date,
    isToday,
    slots,
    notes,
    question: questionSlot ? { trackerId: questionSlot.trackerId, name: questionSlot.name, type: questionSlot.type, prompt: promptFor(questionSlot) } : null,
    empty: slots.every((slot) => slot.entries.length === 0 && slot.state !== 'resolved') && notes.length === 0,
  };
}

function promptFor(slot) {
  if (slot.type === 'time') {
    const name = slot.name.toLowerCase();
    if (name.includes('wake')) return 'What time did you wake up?';
    if (name.includes('sleep')) return 'What time did you go to sleep?';
    return `What time did ${slot.name} happen?`;
  }
  if (slot.type === 'toggle') return `How did ${slot.name} go today?`;
  if (slot.type === 'numeric') return `How much for ${slot.name}?`;
  return `Anything to note about ${slot.name}?`;
}

async function getDay(userId, date) {
  validateDate(date);
  const profile = await getUserProfile(userId);
  const day = await buildDay(userId, date, profile);
  return serializeDay(day, date === profile.today);
}

async function getDayForToday(userId) {
  const profile = await getUserProfile(userId);
  const day = await buildDay(userId, profile.today, profile);
  return serializeDay(day, true);
}

async function updateSlot(userId, date, trackerId, action, payload) {
  validateDate(date);
  const profile = await getUserProfile(userId);
  canEdit(date, profile);
  const day = await buildDay(userId, date, profile);
  const slot = day.slots.find((item) => String(item.trackerId) === trackerId);
  if (!slot) throw Object.assign(new Error('No planned tracker was found for this day'), { status: 404 });

  if (action === 'acknowledge') {
    if (slot.state === 'unseen') {
      slot.state = 'acknowledged';
      slot.acknowledgedAt = new Date();
      await day.save();
    }
    return serializeDay(day, date === profile.today);
  }

  if (action === 'skip') {
    if (!SKIP_REASONS.includes(payload.reason)) throw Object.assign(new Error(`reason must be one of: ${SKIP_REASONS.join(', ')}`), { status: 400 });
    slot.state = 'resolved';
    slot.resolution = 'skipped';
    slot.skipReason = payload.reason;
    await day.save();
    return serializeDay(day, date === profile.today);
  }

  if (action === 'review') {
    if (!['same_event', 'separate_events'].includes(payload.resolution)) {
      throw Object.assign(new Error('resolution must be same_event or separate_events'), { status: 400 });
    }
    if (slot.entries.length < 2) throw Object.assign(new Error('This tracker has no overlapping entries to review'), { status: 409 });
    slot.collisionResolution = payload.resolution;
    slot.collisionReviewedAt = new Date();
    await day.save();
    return serializeDay(day, date === profile.today);
  }

  if (action === 'entry') {
    const { value, deviceId } = payload;
    const validDeviceId = deviceId === undefined || (typeof deviceId === 'string' && deviceId.length <= 120);
    if (!validDeviceId) throw Object.assign(new Error('deviceId must be at most 120 characters'), { status: 400 });
    const valid = slot.type === 'toggle' ? typeof value === 'boolean'
      : slot.type === 'numeric' ? typeof value === 'number' && Number.isFinite(value)
        : slot.type === 'time' ? typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
          : typeof value === 'string' && value.trim().length > 0 && value.length <= 2000;
    if (!valid) throw Object.assign(new Error(`value is invalid for a ${slot.type} tracker`), { status: 400 });
    slot.entries.push({ value, deviceId: deviceId || null, loggedAt: new Date() });
    slot.state = 'resolved';
    slot.resolution = 'done';
    slot.skipReason = null;
    slot.collisionResolution = null;
    slot.collisionReviewedAt = null;
    await day.save();
    return serializeDay(day, date === profile.today);
  }
}

async function addNote(userId, date, payload) {
  validateDate(date);
  const profile = await getUserProfile(userId);
  canEdit(date, profile);
  if (typeof payload.text !== 'string' || !payload.text.trim() || payload.text.trim().length > 2000) {
    throw Object.assign(new Error('text must be between 1 and 2000 characters'), { status: 400 });
  }
  const day = await buildDay(userId, date, profile);
  day.notes.push({ text: payload.text.trim(), deviceId: typeof payload.deviceId === 'string' ? payload.deviceId.slice(0, 120) : null });
  await day.save();
  return serializeDay(day, date === profile.today);
}

async function getWeek(userId, requestedStart) {
  const profile = await getUserProfile(userId);
  const start = requestedStart || getWeekStart(profile.today, profile.weekStartsOn);
  validateDate(start);
  if (getWeekStart(start, profile.weekStartsOn) !== start) throw Object.assign(new Error('weekStart must match the configured first day of the week'), { status: 400 });
  const currentStart = getWeekStart(profile.today, profile.weekStartsOn);
  if (start > currentStart) throw Object.assign(new Error('Future weeks are not available'), { status: 400 });
  const dates = weekDates(start);
  const records = await Day.find({ user: userId, date: { $in: dates } }).sort({ date: 1 });
  const byDate = new Map(records.map((record) => [record.date, record]));
  const days = dates.map((date) => {
    const record = byDate.get(date);
    if (!record) return { date, isToday: date === profile.today, empty: true, entriesCount: 0, notesCount: 0, slots: [] };
    const day = serializeDay(record, date === profile.today);
    const entriesCount = day.slots.reduce((count, slot) => count + slot.entries.length, 0);
    return { date, empty: day.empty, entriesCount, notesCount: day.notes.length, slots: day.slots };
  });
  return { weekStart: start, weekEnd: dates[6], isCurrentWeek: start === currentStart, days };
}

module.exports = { getDay, getDayForToday, updateSlot, addNote, getWeek };
