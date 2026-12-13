const User = require('../auth/user.model');
const Tracker = require('../trackers/tracker.model');
const { validateTrackerInput } = require('../trackers/tracker.service');

const DEFAULT_PROFILE = {
  onboardingComplete: false,
  timezone: 'UTC',
  weekStartsOn: 1,
  routine: { wakeTime: '', sleepTime: '', workStart: '', workEnd: '', freeTime: '', existingHobbies: '' },
};
const ROUTINE_FIELDS = ['wakeTime', 'sleepTime', 'workStart', 'workEnd', 'freeTime', 'existingHobbies'];

function validateRoutine(routine) {
  const result = {};
  for (const field of ROUTINE_FIELDS) {
    const value = routine && routine[field] !== undefined ? routine[field] : '';
    if (typeof value !== 'string' || value.length > 500) throw Object.assign(new Error(`${field} must be a string of at most 500 characters`), { status: 400 });
    const normalized = value.trim();
    if (['wakeTime', 'sleepTime', 'workStart', 'workEnd'].includes(field) && normalized && !/^([01]\d|2[0-3]):[0-5]\d$/.test(normalized)) {
      throw Object.assign(new Error(`${field} must use 24-hour HH:mm format`), { status: 400 });
    }
    result[field] = normalized;
  }
  return result;
}

function validatePreferences(input) {
  const timezone = input.timezone === undefined ? DEFAULT_PROFILE.timezone : input.timezone;
  const weekStartsOn = input.weekStartsOn === undefined ? 1 : input.weekStartsOn;
  if (typeof timezone !== 'string' || timezone.length > 80) throw Object.assign(new Error('A valid timezone is required'), { status: 400 });
  try { new Intl.DateTimeFormat('en-US', { timeZone: timezone }); }
  catch { throw Object.assign(new Error('timezone must be a valid IANA time zone'), { status: 400 }); }
  if (!Number.isInteger(weekStartsOn) || weekStartsOn < 0 || weekStartsOn > 6) throw Object.assign(new Error('weekStartsOn must be from 0 (Sunday) to 6 (Saturday)'), { status: 400 });
  return { timezone, weekStartsOn, routine: validateRoutine(input.routine || {}) };
}

function toPlain(value) {
  if (!value) return {};
  return typeof value.toObject === 'function' ? value.toObject() : value;
}

async function get(userId) {
  const user = await User.findById(userId).select('email profile');
  if (!user) throw Object.assign(new Error('Account not found'), { status: 404 });
  const raw = toPlain(user.profile);
  const profile = { ...DEFAULT_PROFILE, ...raw, routine: { ...DEFAULT_PROFILE.routine, ...toPlain(raw.routine) } };
  return { email: user.email, ...profile };
}

async function setup(userId, input) {
  const user = await User.findById(userId);
  if (!user) throw Object.assign(new Error('Account not found'), { status: 404 });
  if (user.profile?.onboardingComplete) throw Object.assign(new Error('Setup has already been completed'), { status: 409 });
  const body = input || {};
  const preferences = validatePreferences(body);
  if (!Array.isArray(body.trackers) || body.trackers.length < 1 || body.trackers.length > 30) {
    throw Object.assign(new Error('Add between 1 and 30 trackers to finish setup'), { status: 400 });
  }
  const trackers = body.trackers.map((tracker, index) => ({ ...validateTrackerInput(tracker), user: user._id, sortOrder: index }));
  let created = [];
  try {
    created = await Tracker.insertMany(trackers);
    user.profile = { ...preferences, onboardingComplete: true };
    await user.save();
    return { profile: { email: user.email, ...toPlain(user.profile) }, trackers: created };
  } catch (error) {
    if (created.length) await Tracker.deleteMany({ _id: { $in: created.map((tracker) => tracker._id) } });
    throw error;
  }
}

async function update(userId, input) {
  const user = await User.findById(userId);
  if (!user) throw Object.assign(new Error('Account not found'), { status: 404 });
  const preferences = validatePreferences(input || {});
  user.profile = { ...toPlain(user.profile), ...preferences, onboardingComplete: user.profile?.onboardingComplete || false };
  await user.save();
  return { email: user.email, ...user.profile.toObject() };
}

module.exports = { get, setup, update };
