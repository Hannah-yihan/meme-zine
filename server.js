// The Bootleg Meme Transmission Guide — server
// Express static hosting + lowdb stores meme submissions
const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');

// the data folder is not committed to git, so make sure it exists before lowdb writes into it
const dataDir = path.join(__dirname, 'data');
fs.mkdirSync(dataDir, { recursive: true });

// DB_FILE lets a host (Render, Railway, a mounted disk…) point the json file somewhere writable
const adapter = new FileSync(process.env.DB_FILE || path.join(dataDir, 'db.json'));
const db = low(adapter);

// default data shape
db.defaults({ memes: [] }).write();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
// meme images are base64 PNG, allow a larger body limit
app.use(express.json({ limit: '15mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ---- API ----

// list all memes (newest first)
app.get('/api/memes', (req, res) => {
  const memes = db.get('memes').orderBy('createdAt', 'desc').value();
  res.json(memes);
});

// submit a meme
app.post('/api/memes', (req, res) => {
  const { title, author, image, note } = req.body || {};

  if (!image || typeof image !== 'string' || !image.startsWith('data:image/')) {
    return res.status(400).json({ ok: false, error: 'A valid meme image is required.' });
  }

  const meme = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: (title || 'Untitled Transmission').slice(0, 80),
    author: (author || 'anonymous / collective').slice(0, 40),
    note: (note || '').slice(0, 200),
    image,
    createdAt: Date.now(),
  };

  db.get('memes').push(meme).write();
  res.status(201).json({ ok: true, meme });
});

// delete a meme (demo)
app.delete('/api/memes/:id', (req, res) => {
  db.get('memes').remove({ id: req.params.id }).write();
  res.json({ ok: true });
});

// fallback: send unknown routes back to the home page
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Meme zine running at http://localhost:${PORT}`);
});
