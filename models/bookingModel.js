const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    lawyer: { type: String, required: true, trim: true },
    client: { type: String, required: true },
    date: { type: Date, required: true },
    time: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
  },
  { timestamps: true }
);

// One lawyer can't be booked twice for the same slot
bookingSchema.index({ lawyer: 1, date: 1, time: 1 }, { unique: true });

module.exports = mongoose.model('Booking', bookingSchema);
