/* ===== Gallery — load submissions from lowdb ===== */
const grid = document.getElementById('memeGrid');
const emptyState = document.getElementById('emptyState');

function formatTime(ts) {
  const d = new Date(ts);
  return d.toLocaleString('en-GB', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
}

function card(meme) {
  const el = document.createElement('article');
  el.className = 'meme-card';
  el.innerHTML = `
    <img src="${meme.image}" alt="${escapeHtml(meme.title)}" />
    <div class="meta">
      <h4>${escapeHtml(meme.title)}</h4>
      <div class="author">by ${escapeHtml(meme.author)}</div>
      ${meme.note ? `<div class="note">${escapeHtml(meme.note)}</div>` : ''}
      <div class="time">${formatTime(meme.createdAt)}</div>
    </div>`;
  return el;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function load() {
  try {
    const res = await fetch('/api/memes');
    const memes = await res.json();
    grid.innerHTML = '';
    if (!memes.length) {
      emptyState.style.display = 'block';
      return;
    }
    emptyState.style.display = 'none';
    memes.forEach(m => grid.appendChild(card(m)));
  } catch (e) {
    emptyState.style.display = 'block';
    emptyState.querySelector('p').textContent = 'Cannot connect to server: ' + e.message;
  }
}

load();
