const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
  console.error('Missing MONGODB_URI or JWT_SECRET. Copy .env.example to .env and fill them in.');
  process.exit(1);
}

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const Lawyer = require('./models/lawyerModel');

// Load sample lawyers the first time, when the collection is empty
async function seedLawyers() {
  if ((await Lawyer.countDocuments()) === 0) {
    await Lawyer.insertMany(require('./data/lawyers'));
    console.log('Added sample lawyers');
  }
}

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .then(seedLawyers)
  .catch((err) => console.error('MongoDB error:', err.message));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/lawyers', require('./routes/lawyer'));
app.use('/api/bookings', require('./routes/booking'));
app.use('/api/uploads', require('./routes/upload'));

app.use('/api', (req, res) => res.status(404).json({ message: 'Not found' }));

// Central error handler (bad JSON, unexpected errors)
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON' });
  }
  console.error(err);
  res.status(500).json({ message: 'Server error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
