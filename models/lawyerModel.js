const mongoose = require('mongoose');

const lawyerSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, unique: true },
  expertise: { type: String, required: true, trim: true },
  location: { type: String, required: true, trim: true },
  fee: { type: Number, required: true, min: 0 }, // consultation fee in INR
  experience: { type: Number, default: 0, min: 0 }, // years
});

module.exports = mongoose.model('Lawyer', lawyerSchema);
