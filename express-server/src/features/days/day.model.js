const mongoose = require('mongoose');

const entrySchema = new mongoose.Schema({
  entryId: { type: String, required: true, default: () => new mongoose.Types.ObjectId().toString() },
  deviceId: { type: String, default: null, maxlength: 120 },
  value: { type: mongoose.Schema.Types.Mixed, required: true },
  loggedAt: { type: Date, default: Date.now },
}, { _id: false });

const slotSchema = new mongoose.Schema({
  trackerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tracker', required: true },
  name: { type: String, required: true },
  category: { type: String, enum: ['routine', 'habit', 'task', 'activity', 'event'], default: 'routine' },
  fields: { type: [new mongoose.Schema({ key: String, label: String, type: { type: String, enum: ['toggle', 'numeric', 'time', 'note'] }, required: Boolean }, { _id: false })], default: [] },
  type: { type: String, required: false, enum: ['toggle', 'numeric', 'time', 'note', null], default: null },
  state: { type: String, enum: ['unseen', 'acknowledged', 'resolved', 'unlogged'], default: 'unseen' },
  acknowledgedAt: { type: Date, default: null },
  resolution: { type: String, enum: ['done', 'skipped', 'logged', null], default: null },
  skipReason: { type: String, enum: ['sick', 'busy', 'away', 'no_reason', null], default: null },
  collisionResolution: { type: String, enum: ['same_event', 'separate_events', null], default: null },
  collisionReviewedAt: { type: Date, default: null },
  entries: { type: [entrySchema], default: [] },
}, { _id: false });

const noteSchema = new mongoose.Schema({
  noteId: { type: String, required: true, default: () => new mongoose.Types.ObjectId().toString() },
  text: { type: String, required: true, trim: true, maxlength: 2000 },
  loggedAt: { type: Date, default: Date.now },
  deviceId: { type: String, default: null, maxlength: 120 },
}, { _id: false });

const daySchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  date: { type: String, required: true },
  slots: { type: [slotSchema], default: [] },
  notes: { type: [noteSchema], default: [] },
}, { timestamps: true });

daySchema.index({ user: 1, date: 1 }, { unique: true });
module.exports = mongoose.model('Day', daySchema);
