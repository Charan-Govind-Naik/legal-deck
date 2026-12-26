const express = require('express');
const Booking = require('../models/bookingModel');
const Lawyer = require('../models/lawyerModel');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// List my bookings
router.get('/', async (req, res) => {
  const bookings = await Booking.find({ user: req.user.id }).sort({ date: 1, time: 1 });
  res.json(bookings);
});

// Create a booking
router.post('/', async (req, res) => {
  const lawyer = String(req.body.lawyer || '').trim();
  const time = String(req.body.time || '');
  const day = String(req.body.date || '');
  const date = new Date(day);

  if (!lawyer || !/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== day || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    return res.status(400).json({ message: 'Enter a lawyer name, a valid date and a valid time' });
  }

  // Consultation times are in Indian Standard Time
  if (new Date(`${day}T${time}:00+05:30`) <= new Date()) {
    return res.status(400).json({ message: 'Choose a date and time in the future' });
  }

  try {
    const escaped = lawyer.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const found = await Lawyer.findOne({ name: new RegExp(`^${escaped}$`, 'i') });
    if (!found) return res.status(404).json({ message: 'No lawyer with that name. Use Find a Lawyer to pick one' });

    const booking = await Booking.create({
      user: req.user.id,
      client: req.user.username,
      lawyer: found.name, // stored spelling, so the unique slot check works
      date,
      time,
    });
    res.status(201).json({ message: 'Booking confirmed', booking });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'That lawyer is already booked at this time' });
    }
    console.error(err);
    res.status(500).json({ message: 'Could not create booking' });
  }
});

// Cancel one of my bookings
router.delete('/:id', async (req, res) => {
  try {
    const result = await Booking.deleteOne({ _id: req.params.id, user: req.user.id });
    if (!result.deletedCount) return res.status(404).json({ message: 'Booking not found' });
    res.json({ message: 'Booking cancelled' });
  } catch {
    res.status(400).json({ message: 'Invalid booking id' });
  }
});

module.exports = router;
