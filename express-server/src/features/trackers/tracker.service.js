const Tracker = require('./tracker.model');

function validateTrackerInput(input, partial = false) {
  const body = input || {};
  const value = {};
  if (!partial || Object.hasOwn(body, 'name')) {
    if (typeof body.name !== 'string' || !body.name.trim() || body.name.trim().length > 80) throw Object.assign(new Error('name must be 1–80 characters'), { status: 400 });
    value.name = body.name.trim();
  }
  if (!partial || Object.hasOwn(body, 'type')) {
    if (!['toggle', 'numeric', 'time', 'note'].includes(body.type)) throw Object.assign(new Error('type must be toggle, numeric, time, or note'), { status: 400 });
    value.type = body.type;
  }
  if (Object.hasOwn(body, 'daysOfWeek')) {
    if (!Array.isArray(body.daysOfWeek) || !body.daysOfWeek.length || body.daysOfWeek.some((day) => !Number.isInteger(day) || day < 0 || day > 6)) {
      throw Object.assign(new Error('daysOfWeek must contain weekday numbers from 0 (Sunday) to 6 (Saturday)'), { status: 400 });
    }
    value.daysOfWeek = [...new Set(body.daysOfWeek)];
  }
  if (Object.hasOwn(body, 'window')) {
    const window = body.window;
    const validTime = (time) => time === null || time === '' || (typeof time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time));
    if (!window || !validTime(window.start) || !validTime(window.end)) throw Object.assign(new Error('window start and end must be 24-hour times'), { status: 400 });
    value.window = { start: window.start || null, end: window.end || null };
  }
  if (Object.hasOwn(body, 'baseline')) value.baseline = body.baseline;
  if (Object.hasOwn(body, 'sortOrder')) {
    if (!Number.isFinite(body.sortOrder)) throw Object.assign(new Error('sortOrder must be a number'), { status: 400 });
    value.sortOrder = body.sortOrder;
  }
  return value;
}

async function list(userId) {
  return Tracker.find({ user: userId, archivedAt: null }).sort({ sortOrder: 1, createdAt: 1 }).lean();
}

async function create(userId, input) {
  const data = validateTrackerInput(input);
  const count = await Tracker.countDocuments({ user: userId, archivedAt: null });
  return Tracker.create({ ...data, user: userId, sortOrder: count });
}

async function update(userId, trackerId, input) {
  const data = validateTrackerInput(input, true);
  if (!Object.keys(data).length) throw Object.assign(new Error('At least one tracker field is required'), { status: 400 });
  const tracker = await Tracker.findOneAndUpdate({ _id: trackerId, user: userId, archivedAt: null }, { $set: data }, { new: true, runValidators: true });
  if (!tracker) throw Object.assign(new Error('Tracker not found'), { status: 404 });
  return tracker;
}

async function archive(userId, trackerId) {
  const tracker = await Tracker.findOneAndUpdate({ _id: trackerId, user: userId, archivedAt: null }, { $set: { archivedAt: new Date() } }, { new: true });
  if (!tracker) throw Object.assign(new Error('Tracker not found'), { status: 404 });
  return tracker;
}

module.exports = { validateTrackerInput, list, create, update, archive };
