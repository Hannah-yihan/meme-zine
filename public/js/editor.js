/* ===== Studio editor — vanilla JS ===== */
const board = document.getElementById('board');
const brush = document.getElementById('brush');
const fileInput = document.getElementById('fileInput');

const items = [];
let selectedId = null;
let zImage = 0;
let zText = 0;
let lastExport = null;

/* layer plan: images 10–470 · brush ink 500 · captions 600+ */
const IMAGE_Z_BASE = 10, TEXT_Z_BASE = 600;

// init brush canvas resolution
function setupBrush() {
  brush.width = board.clientWidth;
  brush.height = board.clientHeight;
}
setupBrush();
window.addEventListener('resize', () => {
  // resize: keep existing strokes
  const tmp = document.createElement('canvas');
  tmp.width = brush.width; tmp.height = brush.height;
  tmp.getContext('2d').drawImage(brush, 0, 0);
  brush.width = board.clientWidth;
  brush.height = board.clientHeight;
  brush.getContext('2d').drawImage(tmp, 0, 0);
});

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ---------- selection ---------- */
function select(id) {
  selectedId = id;
  items.forEach(it => {
    if (it.el) it.el.classList.toggle('selected', it.id === id);
  });
}
function getSelected() {
  return items.find(it => it.id === selectedId);
}

/* ---------- item rendering ---------- */
function applyPos(item) {
  item.el.style.left = item.x + 'px';
  item.el.style.top = item.y + 'px';
  if (item.type === 'image') {
    item.el.style.width = item.w + 'px';
    item.el.style.height = item.h + 'px';
  } else if (item.inner) {
    item.inner.style.fontSize = item.size + 'px';
  }
  item.el.style.transform = `rotate(${item.rot}deg)`;
  // images climb towards the ink layer, captions always stay above the ink
  item.el.style.zIndex = item.type === 'text'
    ? TEXT_Z_BASE + (++zText % 60)
    : IMAGE_Z_BASE + (++zImage % 460);
}

function renderItem(item) {
  const el = document.createElement('div');
  el.className = 'item' + (item.type === 'text' ? ' textbox' : '');

  if (item.type === 'image') {
    const img = document.createElement('img');
    img.src = item.src;
    el.appendChild(img);
  } else {
    // a caption = drag handle + editable text, so it can be dropped anywhere
    const grip = document.createElement('span');
    grip.className = 'grip';
    grip.textContent = '⠿ drag';
    const inner = document.createElement('div');
    inner.className = 'txt';
    inner.contentEditable = 'true';
    inner.spellcheck = false;
    inner.textContent = item.text;
    inner.style.fontSize = item.size + 'px';
    inner.style.color = item.color || '#000';
    inner.addEventListener('input', () => { item.text = inner.textContent; });
    el.appendChild(grip);
    el.appendChild(inner);
    item.inner = inner;
  }

  board.appendChild(el);
  item.el = el;
  applyPos(item);
  attachDrag(item);
}

function attachDrag(item) {
  const el = item.el;
  // captions are dragged by their grip, pictures anywhere
  const handle = item.type === 'text' ? el.querySelector('.grip') : el;

  el.addEventListener('pointerdown', () => select(item.id));

  handle.addEventListener('pointerdown', (e) => {
    select(item.id);
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX, startY = e.clientY;
    const origX = item.x, origY = item.y;
    const move = (ev) => {
      item.x = origX + ev.clientX - startX;
      item.y = origY + ev.clientY - startY;
      applyPos(item);
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  });
}

/* ---------- add assets ---------- */
function addImage(src, opts = {}) {
  const img = new Image();
  img.onload = () => {
    let w, h, x, y;

    if (/bg-[a-z]+-checker/.test(src) && opts.maxW == null) {
      // a background always covers the whole square board
      w = board.clientWidth;
      h = board.clientHeight;
      x = 0;
      y = 0;
    } else {
      const maxW = opts.maxW || 200;
      w = Math.min(maxW, img.naturalWidth);
      h = w * img.naturalHeight / img.naturalWidth;
      if (opts.maxH && h > opts.maxH) {
        h = opts.maxH;
        w = h * img.naturalWidth / img.naturalHeight;
      }
      // fresh stickers land near the centre, with a little jitter so they don't stack exactly
      x = opts.x != null ? opts.x : Math.round((board.clientWidth - w) / 2 + (Math.random() - 0.5) * 70);
      y = opts.y != null ? opts.y : Math.round((board.clientHeight - h) / 2 + (Math.random() - 0.5) * 70);
    }

    const item = { id: uid(), type: 'image', src, img, x, y, w, h, rot: 0 };
    items.push(item);
    renderItem(item);
    select(item.id);
  };
  img.src = src;
}

function addText() {
  const item = {
    id: uid(), type: 'text', text: 'type here…',
    x: 70, y: 70, w: 220, h: 44,
    size: 32, color: '#000', rot: 0,
  };
  items.push(item);
  renderItem(item);
  select(item.id);
  if (item.inner) {
    const r = document.createRange();
    r.selectNodeContents(item.inner);
    const s = window.getSelection();
    s.removeAllRanges();
    s.addRange(r);
    item.inner.focus();
  }
}

// tray: click to add, drag to drop
document.querySelectorAll('.panel .tray img').forEach(thumb => {
  thumb.addEventListener('click', () => addImage(thumb.src));
  thumb.addEventListener('dragstart', (e) => {
    e.dataTransfer.setData('text/uri-list', thumb.src);
  });
});

// board drop target
board.addEventListener('dragover', (e) => e.preventDefault());
board.addEventListener('drop', (e) => {
  e.preventDefault();
  const src = e.dataTransfer.getData('text/uri-list');
  if (src) addImage(src);
});

// click empty board to deselect
board.addEventListener('pointerdown', (e) => {
  if (e.target === board || e.target === brush) select(null);
});

// keyboard delete
window.addEventListener('keydown', (e) => {
  const ae = document.activeElement;
  if ((e.key === 'Delete' || e.key === 'Backspace') &&
      ae.tagName !== 'INPUT' && ae.tagName !== 'TEXTAREA' && !ae.isContentEditable) {
    const it = getSelected();
    if (it) { e.preventDefault(); removeItem(it); }
  }
});

function removeItem(it) {
  it.el.remove();
  const i = items.indexOf(it);
  if (i > -1) items.splice(i, 1);
  if (selectedId === it.id) selectedId = null;
}

/* ---------- brush + eraser ---------- */
const bctx = brush.getContext('2d');
let drawing = false;
let tool = 'none';   // 'none' | 'brush' | 'erase'

function strokeStyleNow() {
  const erasing = tool === 'erase';
  const size = Number(document.getElementById('brushSize').value);
  // destination-out only rubs out what the brush already painted
  bctx.globalCompositeOperation = erasing ? 'destination-out' : 'source-over';
  bctx.strokeStyle = document.getElementById('brushColor').value;
  bctx.lineWidth = erasing ? size * 2 : size;
  bctx.lineCap = 'round';
  bctx.lineJoin = 'round';
}

function pointAt(e) {
  const r = brush.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
}

brush.addEventListener('pointerdown', (e) => {
  if (tool === 'none') return;
  drawing = true;
  const [x, y] = pointAt(e);
  bctx.beginPath();
  bctx.moveTo(x, y);
  strokeStyleNow();
  bctx.lineTo(x + 0.01, y + 0.01);   // a single click still leaves a dot / a clean erased spot
  bctx.stroke();
});
brush.addEventListener('pointermove', (e) => {
  if (!drawing || tool === 'none') return;
  const [x, y] = pointAt(e);
  bctx.lineTo(x, y);
  strokeStyleNow();
  bctx.stroke();
});
window.addEventListener('pointerup', () => { drawing = false; });

const btnBrushEl = document.getElementById('btnBrush');
const btnEraserEl = document.getElementById('btnEraser');

function setTool(next) {
  tool = tool === next ? 'none' : next;
  board.style.cursor = tool === 'none' ? 'default' : 'crosshair';
  brush.style.pointerEvents = tool === 'none' ? 'none' : 'auto';
  btnBrushEl.classList.toggle('btn-pink', tool === 'brush');
  btnEraserEl.classList.toggle('btn-pink', tool === 'erase');
}
btnBrushEl.addEventListener('click', () => setTool('brush'));
btnEraserEl.addEventListener('click', () => setTool('erase'));

document.getElementById('brushSize').addEventListener('input', (e) => {
  document.getElementById('brushSizeLabel').textContent = e.target.value;
});

/* ---------- toolbar ---------- */
document.getElementById('btnText').addEventListener('click', addText);

document.getElementById('btnUpload').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => {
  const file = fileInput.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => addImage(reader.result, { maxW: 240 });
  reader.readAsDataURL(file);
});

document.getElementById('btnScaleUp').addEventListener('click', () => {
  const it = getSelected(); if (!it) return;
  const k = 1.1;
  it.w *= k;
  if (it.type === 'image') it.h *= k; else it.size *= k;
  applyPos(it);
});
document.getElementById('btnScaleDown').addEventListener('click', () => {
  const it = getSelected(); if (!it) return;
  const k = 0.9;
  it.w *= k;
  if (it.type === 'image') it.h *= k; else it.size *= k;
  applyPos(it);
});
document.getElementById('btnRotate').addEventListener('click', () => {
  const it = getSelected(); if (!it) return;
  it.rot += 15;
  applyPos(it);
});
document.getElementById('btnDelete').addEventListener('click', () => {
  const it = getSelected(); if (!it) return;
  removeItem(it);
});
document.getElementById('btnClear').addEventListener('click', () => {
  if (!confirm('Clear the whole canvas?')) return;
  items.forEach(it => it.el.remove());
  items.length = 0;
  bctx.clearRect(0, 0, brush.width, brush.height);
  selectedId = null;
});

/* ---------- export PNG ---------- */
/* draw order mirrors the on-screen layers: pictures → ink → captions */
function exportPNG() {
  const w = board.clientWidth, h = board.clientHeight;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);

  const zOf = (it) => Number(it.el && it.el.style.zIndex) || 10;
  const pictures = items.filter(it => it.type === 'image' && it.img).sort((a, b) => zOf(a) - zOf(b));
  const captions = items.filter(it => it.type === 'text').sort((a, b) => zOf(a) - zOf(b));

  pictures.forEach(it => {
    ctx.save();
    ctx.translate(it.x + it.w / 2, it.y + it.h / 2);
    ctx.rotate(it.rot * Math.PI / 180);
    ctx.drawImage(it.img, -it.w / 2, -it.h / 2, it.w, it.h);
    ctx.restore();
  });

  // brush strokes go over the memes
  ctx.drawImage(brush, 0, 0, w, h);

  captions.forEach(it => {
    ctx.save();
    ctx.translate(it.x + 6, it.y + 16);
    ctx.rotate(it.rot * Math.PI / 180);
    ctx.font = `${it.size}px Caveat, "Noto Sans SC", cursive`;
    ctx.fillStyle = it.color || '#000';
    ctx.textBaseline = 'top';
    ctx.fillText(it.text || '', 0, 0);
    ctx.restore();
  });
  return c.toDataURL('image/png');
}

document.getElementById('btnDownload').addEventListener('click', () => {
  const url = exportPNG();
  const a = document.createElement('a');
  a.href = url;
  a.download = 'bootleg-meme.png';
  a.click();
});

/* ---------- submit to Gallery ---------- */
const mask = document.getElementById('modalMask');
document.getElementById('btnSubmit').addEventListener('click', () => {
  lastExport = exportPNG();
  mask.classList.add('open');
});
document.getElementById('btnCancel').addEventListener('click', () => mask.classList.remove('open'));

document.getElementById('btnConfirm').addEventListener('click', async () => {
  const payload = {
    title: document.getElementById('memeTitle').value.trim(),
    author: document.getElementById('memeAuthor').value.trim(),
    note: document.getElementById('memeNote').value.trim(),
    image: lastExport,
  };
  const btn = document.getElementById('btnConfirm');
  btn.disabled = true;
  try {
    const res = await fetch('/api/memes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      location.href = '/gallery.html';
    } else {
      const err = await res.json().catch(() => ({}));
      alert('Submission failed: ' + (err.error || 'Unknown error'));
    }
  } catch (e) {
    alert('Network error: ' + e.message);
  } finally {
    btn.disabled = false;
  }
});

/* ================= Cutout Studio ================= */
const cutMask = document.getElementById('cutMask');
const cutCanvas = document.getElementById('cutCanvas');
const cctx = cutCanvas.getContext('2d', { willReadFrequently: true });
const cutStatus = document.getElementById('cutStatus');
const tolInput = document.getElementById('cutTol');
const tolLabel = document.getElementById('tolLabel');
const cutFile = document.getElementById('cutFile');

let cutOrig = null;
let eraseMode = false;
let cutReady = false;

const setStatus = (t) => { cutStatus.textContent = t; };
const tol = () => Number(tolInput.value);

tolInput.addEventListener('input', () => { tolLabel.textContent = tolInput.value; });

document.getElementById('btnCutout').addEventListener('click', () => cutMask.classList.add('open'));
document.getElementById('cutClose').addEventListener('click', () => cutMask.classList.remove('open'));

function loadCutSource(src) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const max = 860;
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    cutCanvas.width = Math.max(1, Math.round(img.naturalWidth * k));
    cutCanvas.height = Math.max(1, Math.round(img.naturalHeight * k));
    cctx.clearRect(0, 0, cutCanvas.width, cutCanvas.height);
    cctx.drawImage(img, 0, 0, cutCanvas.width, cutCanvas.height);
    cutOrig = cctx.getImageData(0, 0, cutCanvas.width, cutCanvas.height);
    cutReady = true;
    setStatus('Loaded. Try "Remove background", or switch on Erase mode and click a background area.');
  };
  img.onerror = () => setStatus('Could not load that image.');
  img.src = src;
}

document.querySelectorAll('#cutSources img').forEach(thumb => {
  thumb.addEventListener('click', () => {
    document.querySelectorAll('#cutSources img').forEach(t => t.classList.remove('active'));
    thumb.classList.add('active');
    loadCutSource(thumb.dataset.src || thumb.src);
  });
});

document.getElementById('cutUpload').addEventListener('click', () => cutFile.click());
cutFile.addEventListener('change', () => {
  const f = cutFile.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = () => loadCutSource(r.result);
  r.readAsDataURL(f);
});

/* --- erase one colour region connected to the clicked pixel --- */
function floodErase(x, y, tolerance) {
  const w = cutCanvas.width, h = cutCanvas.height;
  if (x < 0 || y < 0 || x >= w || y >= h) return 0;
  const imgData = cctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const start = y * w + x;
  const i0 = start * 4;
  if (d[i0 + 3] === 0) return 0;
  const r0 = d[i0], g0 = d[i0 + 1], b0 = d[i0 + 2];
  const lim = tolerance * tolerance * 3;
  const visited = new Uint8Array(w * h);
  const stack = [start];
  let cleared = 0;

  while (stack.length) {
    const p = stack.pop();
    if (visited[p]) continue;
    visited[p] = 1;
    const i = p * 4;
    if (d[i + 3] === 0) continue;
    const dr = d[i] - r0, dg = d[i + 1] - g0, db = d[i + 2] - b0;
    if (dr * dr + dg * dg + db * db > lim) continue;
    d[i + 3] = 0;
    cleared++;
    const px = p % w, py = (p - px) / w;
    if (px > 0) stack.push(p - 1);
    if (px < w - 1) stack.push(p + 1);
    if (py > 0) stack.push(p - w);
    if (py < h - 1) stack.push(p + w);
  }
  cctx.putImageData(imgData, 0, 0);
  return cleared;
}

/* --- remove the background attached to the image border --- */
function autoRemove(tolerance) {
  const w = cutCanvas.width, h = cutCanvas.height;
  const imgData = cctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  let rs = 0, gs = 0, bs = 0, n = 0;
  const seeds = [];
  const pushBorder = (x, y) => {
    const i = (y * w + x) * 4;
    if (d[i + 3] === 0) return;
    rs += d[i]; gs += d[i + 1]; bs += d[i + 2]; n++;
    seeds.push(y * w + x);
  };
  const step = Math.max(1, Math.floor(Math.min(w, h) / 60));
  for (let x = 0; x < w; x += step) { pushBorder(x, 0); pushBorder(x, h - 1); }
  for (let y = 0; y < h; y += step) { pushBorder(0, y); pushBorder(w - 1, y); }
  if (!n) return 0;

  const r0 = rs / n, g0 = gs / n, b0 = bs / n;
  const lim = tolerance * tolerance * 3;
  const visited = new Uint8Array(w * h);
  const stack = seeds;
  let cleared = 0;

  while (stack.length) {
    const p = stack.pop();
    if (visited[p]) continue;
    visited[p] = 1;
    const i = p * 4;
    if (d[i + 3] === 0) continue;
    const dr = d[i] - r0, dg = d[i + 1] - g0, db = d[i + 2] - b0;
    if (dr * dr + dg * dg + db * db > lim) continue;
    d[i + 3] = 0;
    cleared++;
    const px = p % w, py = (p - px) / w;
    if (px > 0) stack.push(p - 1);
    if (px < w - 1) stack.push(p + 1);
    if (py > 0) stack.push(p - w);
    if (py < h - 1) stack.push(p + w);
  }
  cctx.putImageData(imgData, 0, 0);
  return cleared;
}

document.getElementById('cutAuto').addEventListener('click', () => {
  if (!cutReady) return setStatus('Load an image first.');
  const c = autoRemove(tol());
  setStatus(c ? `Removed ${c.toLocaleString()} background pixels. Use "Restore original" to undo.`
              : 'Nothing matched at this tolerance. Raise it, or use Erase mode.');
});

document.getElementById('cutErase').addEventListener('click', (e) => {
  eraseMode = !eraseMode;
  e.currentTarget.textContent = 'Erase mode: ' + (eraseMode ? 'ON' : 'OFF');
  e.currentTarget.classList.toggle('btn-pink', eraseMode);
  setStatus(eraseMode ? 'Erase mode on — click a background area to remove it.' : 'Erase mode off.');
});

document.getElementById('cutRestore').addEventListener('click', () => {
  if (!cutOrig) return;
  cctx.putImageData(cutOrig, 0, 0);
  setStatus('Restored the original image.');
});

function canvasPoint(e) {
  const r = cutCanvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * (cutCanvas.width / r.width);
  const y = (e.clientY - r.top) * (cutCanvas.height / r.height);
  return { x: Math.round(x), y: Math.round(y) };
}

let lastErase = 0;
cutCanvas.addEventListener('pointerdown', (e) => {
  if (!eraseMode || !cutReady) return;
  const { x, y } = canvasPoint(e);
  floodErase(x, y, tol());
  lastErase = Date.now();
});
cutCanvas.addEventListener('pointermove', (e) => {
  if (!eraseMode || !cutReady || e.buttons !== 1) return;
  if (Date.now() - lastErase < 90) return;
  const { x, y } = canvasPoint(e);
  floodErase(x, y, tol());
  lastErase = Date.now();
});

/* --- trim transparent margins, return dataURL --- */
function trimmedDataURL(canvas, pad = 4) {
  const w = canvas.width, h = canvas.height;
  const d = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
  maxX = Math.min(w - 1, maxX + pad); maxY = Math.min(h - 1, maxY + pad);
  const tw = maxX - minX + 1, th = maxY - minY + 1;
  const out = document.createElement('canvas');
  out.width = tw; out.height = th;
  out.getContext('2d').drawImage(canvas, minX, minY, tw, th, 0, 0, tw, th);
  return out.toDataURL('image/png');
}

document.getElementById('cutAdd').addEventListener('click', () => {
  if (!cutReady) return setStatus('Load an image first.');
  const url = trimmedDataURL(cutCanvas);
  if (!url) return setStatus('Everything is transparent — nothing to add.');
  addImage(url, { maxW: 220, x: Math.max(20, (board.clientWidth - 220) / 2), y: 80 });
  cutMask.classList.remove('open');
});

/* --- slice the sheet into a grid of individual stickers --- */
document.getElementById('cutSlice').addEventListener('click', () => {
  if (!cutReady) return setStatus('Load an image first.');
  const n = 3;
  const w = cutCanvas.width, h = cutCanvas.height;
  const cw = Math.floor(w / n), ch = Math.floor(h / n);

  autoRemove(tol());

  // lay the 9 pieces out in a tidy grid instead of stacking them in one spot
  const bw = board.clientWidth, bh = board.clientHeight;
  const cell = Math.min(bw, bh) / n;
  const originX = (bw - cell * n) / 2;
  const originY = (bh - cell * n) / 2;

  let added = 0;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const tile = document.createElement('canvas');
      tile.width = cw; tile.height = ch;
      tile.getContext('2d').drawImage(cutCanvas, c * cw, r * ch, cw, ch, 0, 0, cw, ch);
      const url = trimmedDataURL(tile, 2);
      if (url) {
        addImage(url, {
          maxW: cell * 0.72,
          maxH: cell * 0.78,
          x: originX + c * cell + cell * 0.14,
          y: originY + r * cell + cell * 0.11,
        });
        added++;
      }
    }
  }
  setStatus(`Sliced ${added} stickers onto the board.`);
  if (added) cutMask.classList.remove('open');
});