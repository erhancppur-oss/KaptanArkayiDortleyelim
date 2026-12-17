'use strict';
// ===================== core: canvas, helpers, save, Android bridge =====================
const $ = s => document.querySelector(s);
const cv = $('#game');
const ctx = cv.getContext('2d');
const BASE_H = 1280, MIN_W = 600;
let VW = 720, VH = 1280, SCALE = 1, DPR = 1, OY = 0; // OY: vertical offset of the 1280-tall scene

function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth, h = window.innerHeight;
  SCALE = Math.min(h / BASE_H, w / MIN_W);
  VW = w / SCALE;
  VH = h / SCALE;
  OY = (VH - BASE_H) * 0.4;
  cv.width = Math.round(w * DPR);
  cv.height = Math.round(h * DPR);
  cv.style.width = w + 'px';
  cv.style.height = h + 'px';
}
window.addEventListener('resize', resize);
resize();

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const irand = (a, b) => Math.floor(rand(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const sgn = v => v < 0 ? -1 : 1;
const TAU = Math.PI * 2;
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i), hash(i + 1), u) * 2 - 1; }

// ---- save ----
const SAVE_KEY = 'kaptan_v1';
const SAVE = Object.assign({ best: 0, endlessBest: 0, unlocked: 1, stars: [], sfx: true, voice: true, tilt: false, vib: true, played: 0 },
  (() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch (e) { return {}; } })());
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) {} }

// ---- Android bridge (window.Android exists only inside the app) ----
const AND = window.Android || null;
function vibrate(ms) { if (!SAVE.vib) return; try { if (AND) AND.vibrate(ms); else if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }
function setBanner(on) { try { AND && AND.setBanner(on); } catch (e) {} }

function toast(msg, ms) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), ms || 1800);
}

// ---- drawing helpers ----
const INK = '#2b1d44';
function rr(x, y, w, h, r, keep) {
  if (!keep) ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function fillStroke(fill, lw, stroke) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = stroke || INK; ctx.stroke(); }
}
function circle(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
function ellipse(x, y, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); }
function line(x1, y1, x2, y2, w, col, cap) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.lineWidth = w; ctx.strokeStyle = col; ctx.lineCap = cap || 'round'; ctx.stroke();
}
// a limb drawn as two segments with an elbow/knee; outline then colour
function limb(x1, y1, x2, y2, len1, len2, bendDir, w, col) {
  const dx = x2 - x1, dy = y2 - y1;
  let d = Math.hypot(dx, dy);
  const maxd = len1 + len2;
  let ex, ey;
  if (d >= maxd * 0.999) { ex = x1 + dx * len1 / maxd; ey = y1 + dy * len1 / maxd; }
  else {
    const a = Math.acos(clamp((len1 * len1 + d * d - len2 * len2) / (2 * len1 * d), -1, 1));
    const base = Math.atan2(dy, dx) + a * bendDir;
    ex = x1 + Math.cos(base) * len1; ey = y1 + Math.sin(base) * len1;
  }
  ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(ex, ey); ctx.lineTo(x2, y2);
  ctx.lineCap = 'round'; ctx.lineWidth = w + 9; ctx.strokeStyle = INK; ctx.stroke();
  ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke();
  return [ex, ey];
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; } else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
  return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
}
