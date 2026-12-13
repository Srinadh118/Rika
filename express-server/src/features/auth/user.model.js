const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 254 },
  passwordHash: { type: String, required: true, select: false },
  profile: {
    onboardingComplete: { type: Boolean, default: false },
    timezone: { type: String, default: 'UTC' },
    weekStartsOn: { type: Number, min: 0, max: 6, default: 1 },
    routine: {
      wakeTime: { type: String, default: '' },
      sleepTime: { type: String, default: '' },
      workStart: { type: String, default: '' },
      workEnd: { type: String, default: '' },
      freeTime: { type: String, default: '' },
      existingHobbies: { type: String, default: '' },
    },
  },
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
