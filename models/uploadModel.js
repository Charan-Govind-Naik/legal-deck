const mongoose = require('mongoose');

const uploadSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    originalName: { type: String, required: true },
    storedName: { type: String, required: true },
    description: { type: String, default: '', maxlength: 500 },
    size: { type: Number, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Upload', uploadSchema);
