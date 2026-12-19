const mongoose = require('mongoose');

const trackerSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  category: { type: String, enum: ['routine', 'habit', 'task', 'activity', 'event'], default: 'routine' },
  fields: { type: [new mongoose.Schema({ key: { type: String, required: true }, label: { type: String, required: true }, type: { type: String, required: true, enum: ['toggle', 'numeric', 'time', 'note'] }, required: { type: Boolean, default: true } }, { _id: false })], default: [] },
  type: { type: String, required: false, enum: ['toggle', 'numeric', 'time', 'note', null], default: null },
  daysOfWeek: { type: [Number], default: [1, 2, 3, 4, 5, 6, 0] },
  window: {
    start: { type: String, default: null },
    end: { type: String, default: null },
  },
  baseline: { type: mongoose.Schema.Types.Mixed, default: null },
  sortOrder: { type: Number, default: 0 },
  archivedAt: { type: Date, default: null },
}, { timestamps: true });

trackerSchema.index({ user: 1, archivedAt: 1, sortOrder: 1 });
module.exports = mongoose.model('Tracker', trackerSchema);
