# The Bootleg Meme Transmission Guide

A collaborative meme-remix web app. Visitors drag stickers onto a shared board, type captions,
draw, cut out their own images, and submit the result to a public gallery where everyone else can see it.

**Live demo:** <https://meme-zine.onrender.com> *(free tier — the first load may take up to a minute to wake up)*

## How it works

Four pages:

- **Home** — the concept, told in four narrative bands (disclaimer, four steps, nine cats, value flow).
- **Guide** — *The Manual*: ten zine spreads, laid out in an alternating left/right rhythm.
- **Studio** — the editor: sticker tray, square board, tools, and the Cutout Studio.
- **Gallery** — every submitted meme, newest first, served from the database.

## Tech stack

- **Backend:** Node.js + Express + lowdb (a JSON file acts as the database)
- **Frontend:** vanilla HTML / CSS / JavaScript, no framework
- Memes are exported as base64 PNG and stored in `data/db.json`

## Run locally

```bash
npm install
npm start
```

Then open <http://localhost:3000>. The server reads `PORT` from the environment if one is provided.

## Project structure

```
meme-zine/
├── server.js          # Express server + REST API
├── render.yaml        # deployment blueprint
├── data/db.json       # lowdb storage (created at runtime, gitignored)
├── public/
│   ├── index.html     # Home
│   ├── guide.html     # The Manual
│   ├── studio.html    # Editor + Cutout Studio
│   ├── gallery.html   # Gallery
│   ├── css/style.css
│   ├── js/editor.js
│   ├── js/gallery.js
│   └── assets/        # cut-out cats, scene stickers, checker backgrounds, zine spreads
├── tools/             # offline asset preparation scripts (Python + Pillow)
└── package.json
```

## API

| Method | Path | Description |
|---|---|---|
| GET | `/api/memes` | List all memes, newest first |
| POST | `/api/memes` | Submit a meme `{ title, author, note, image }` |
| DELETE | `/api/memes/:id` | Delete a meme |

## Features worth pointing at

**Layered board.** Pictures sit in the lowest band (z-index 10+), brush ink in a canvas fixed at 500,
captions above it at 600+. The board uses `isolation: isolate` so that stacking never leaks out and covers a dialog.

**Cutout Studio.** No ML model and no third-party API — plain Canvas pixel work:

- *Remove background* — samples seed colours along the four borders, then flood-fills connected
  background pixels to transparent
- *Erase mode* — same flood fill, seeded from the pixel you click, for touch-ups
- *Tolerance* — colour distance; 30–40 works for white sticker sheets, photos need more
- *Restore original* — undo at any time
- *Slice sheet 3 × 3* — cuts a 3×3 sticker sheet into nine separate transparent stickers and lays them out on the board
- *Add to board* — drops the current cutout onto the canvas as a sticker

**Export.** `toDataURL` re-composes the board in the same layer order you see on screen, so the saved
PNG matches the editor exactly.
