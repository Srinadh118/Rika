const Tracker = require('./tracker.model');

const TRACKER_CATEGORIES = ['routine', 'habit', 'task', 'activity', 'event'];
const FIELD_TYPES = ['toggle', 'numeric', 'time', 'note'];

function toPlain(value) {
  return value && typeof value.toObject === 'function' ? value.toObject() : (value || {});
}

function normalizeFields(fields, legacyType, name = 'Value') {
  if (Array.isArray(fields) && fields.length) return fields.map((field) => ({
    key: field.key,
    label: field.label,
    type: field.type === 'text' ? 'note' : field.type,
    required: field.required !== false,
  }));
  if (FIELD_TYPES.includes(legacyType)) return [{ key: 'value', label: name, type: legacyType, required: true }];
  return [];
}

function trackerDefinition(tracker) {
  const plain = toPlain(tracker);
  const fields = normalizeFields(plain.fields, plain.type, plain.name);
  return {
    ...plain,
    category: TRACKER_CATEGORIES.includes(plain.category) ? plain.category : 'routine',
    fields,
    type: FIELD_TYPES.includes(plain.type) ? plain.type : (fields.length === 1 ? fields[0].type : null),
  };
}

function validateFields(fields) {
  if (!Array.isArray(fields) || fields.length < 1 || fields.length > 12) {
    throw Object.assign(new Error('fields must contain between 1 and 12 value definitions'), { status: 400 });
  }
  const seenKeys = new Set();
  return fields.map((field) => {
    if (!field || typeof field !== 'object' || Array.isArray(field)) {
      throw Object.assign(new Error('Each field must be an object'), { status: 400 });
    }
    const key = typeof field.key === 'string' ? field.key.trim().toLowerCase() : '';
    if (!/^[a-z][a-z0-9_]{0,39}$/.test(key)) {
      throw Object.assign(new Error('field key must start with a letter and contain only letters, numbers, and underscores'), { status: 400 });
    }
    if (seenKeys.has(key)) throw Object.assign(new Error(`field key '${key}' must be unique`), { status: 400 });
    seenKeys.add(key);
    const label = typeof field.label === 'string' ? field.label.trim() : '';
    if (!label || label.length > 80) throw Object.assign(new Error('field label must be 1–80 characters'), { status: 400 });
    const type = field.type === 'text' ? 'note' : field.type;
    if (!FIELD_TYPES.includes(type)) throw Object.assign(new Error(`field type must be one of: ${FIELD_TYPES.join(', ')}`), { status: 400 });
    if (field.required !== undefined && typeof field.required !== 'boolean') {
      throw Object.assign(new Error('field required must be a boolean'), { status: 400 });
    }
    return { key, label, type, required: field.required !== false };
  });
}

function validateTrackerInput(input, partial = false) {
  const body = input || {};
  const value = {};
  if (!partial || Object.hasOwn(body, 'name')) {
    if (typeof body.name !== 'string' || !body.name.trim() || body.name.trim().length > 80) {
      throw Object.assign(new Error('name must be 1–80 characters'), { status: 400 });
    }
    value.name = body.name.trim();
  }
  if (Object.hasOwn(body, 'category') || !partial) {
    const category = body.category === undefined ? 'routine' : body.category;
    if (!TRACKER_CATEGORIES.includes(category)) {
      throw Object.assign(new Error(`category must be one of: ${TRACKER_CATEGORIES.join(', ')}`), { status: 400 });
    }
    value.category = category;
  }
  if (Object.hasOwn(body, 'fields')) {
    value.fields = validateFields(body.fields);
    value.type = value.fields.length === 1 ? value.fields[0].type : null;
  } else if (Object.hasOwn(body, 'type')) {
    if (!FIELD_TYPES.includes(body.type)) throw Object.assign(new Error(`type must be one of: ${FIELD_TYPES.join(', ')}`), { status: 400 });
    value.type = body.type;
    value.fields = [{ key: 'value', label: value.name || body.name || 'Value', type: body.type, required: true }];
  } else if (!partial) {
    throw Object.assign(new Error('fields must define at least one value'), { status: 400 });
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
  const trackers = await Tracker.find({ user: userId, archivedAt: null }).sort({ sortOrder: 1, createdAt: 1 }).lean();
  return trackers.map(trackerDefinition);
}

async function create(userId, input) {
  const data = validateTrackerInput(input);
  const count = await Tracker.countDocuments({ user: userId, archivedAt: null });
  return trackerDefinition(await Tracker.create({ ...data, user: userId, sortOrder: count }));
}

async function update(userId, trackerId, input) {
  const data = validateTrackerInput(input, true);
  if (!Object.keys(data).length) throw Object.assign(new Error('At least one tracker field is required'), { status: 400 });
  const tracker = await Tracker.findOneAndUpdate({ _id: trackerId, user: userId, archivedAt: null }, { $set: data }, { new: true, runValidators: true });
  if (!tracker) throw Object.assign(new Error('Tracker not found'), { status: 404 });
  return trackerDefinition(tracker);
}

async function archive(userId, trackerId) {
  const tracker = await Tracker.findOneAndUpdate({ _id: trackerId, user: userId, archivedAt: null }, { $set: { archivedAt: new Date() } }, { new: true });
  if (!tracker) throw Object.assign(new Error('Tracker not found'), { status: 404 });
  return trackerDefinition(tracker);
}

module.exports = { TRACKER_CATEGORIES, FIELD_TYPES, trackerDefinition, validateTrackerInput, list, create, update, archive };
