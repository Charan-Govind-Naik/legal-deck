const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const Upload = require('../models/uploadModel');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED = new Set(['.pdf', '.doc', '.docx', '.txt', '.jpg', '.jpeg', '.png']);

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    // Random name: never trust the client's filename on disk
    filename: (req, file, cb) =>
      cb(null, crypto.randomBytes(16).toString('hex') + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => {
    if (ALLOWED.has(path.extname(file.originalname).toLowerCase())) return cb(null, true);
    cb(new Error('File type not allowed. Use PDF, DOC, DOCX, TXT, JPG or PNG'));
  },
});

// Upload a document
router.post('/', (req, res) => {
  upload.single('file')(req, res, async (err) => {
    if (err) {
      const message = err.code === 'LIMIT_FILE_SIZE' ? 'File is larger than 5 MB' : err.message;
      return res.status(400).json({ message });
    }
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    try {
      const doc = await Upload.create({
        user: req.user.id,
        originalName: req.file.originalname,
        storedName: req.file.filename,
        description: String(req.body.description || '').slice(0, 500),
        size: req.file.size,
      });
      res.status(201).json({ message: 'File uploaded successfully', upload: doc });
    } catch (e) {
      fs.unlink(req.file.path, () => {});
      console.error(e);
      res.status(500).json({ message: 'Could not save upload' });
    }
  });
});

// List my uploads
router.get('/', async (req, res) => {
  res.json(await Upload.find({ user: req.user.id }).sort({ createdAt: -1 }).select('-storedName'));
});

// Download one of my uploads
router.get('/:id/download', async (req, res) => {
  try {
    const doc = await Upload.findOne({ _id: req.params.id, user: req.user.id });
    if (!doc) return res.status(404).json({ message: 'File not found' });
    res.download(path.join(UPLOAD_DIR, doc.storedName), doc.originalName);
  } catch {
    res.status(400).json({ message: 'Invalid file id' });
  }
});

module.exports = router;
