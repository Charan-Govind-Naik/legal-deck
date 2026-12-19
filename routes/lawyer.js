const express = require('express');
const Lawyer = require('../models/lawyerModel');

const router = express.Router();

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Public: search lawyers by expertise, location (partial match) and max fee
router.get('/', async (req, res) => {
  const filter = {};

  const expertise = String(req.query.expertise || '').trim();
  if (expertise) filter.expertise = expertise;

  const location = String(req.query.location || '').trim();
  if (location) filter.location = new RegExp(escapeRegex(location), 'i');

  if (req.query.maxFee !== undefined && String(req.query.maxFee).trim() !== '') {
    const maxFee = Number(req.query.maxFee);
    if (Number.isNaN(maxFee) || maxFee < 0) {
      return res.status(400).json({ message: 'Max fee must be a positive number' });
    }
    filter.fee = { $lte: maxFee };
  }

  try {
    const lawyers = await Lawyer.find(filter).sort({ fee: 1, name: 1 }).limit(50);
    res.json(lawyers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not search lawyers' });
  }
});

module.exports = router;
