// ===================== scene: bus interior, city through the windows, passengers =====================
const Y = { ceil: 230, rail: 248, winT: 272, winB: 560, seatT: 585, cush: 780, seatB: 900, floor: 880, npcFeet: 955, feet: 1035 };

const PAL = {
  morning: { sky: ['#8fd3ff', '#ffe7b5'], far: '#a9bfdc', lights: 0, tint: null, ground: '#9a9a8e' },
  noon: { sky: ['#4fb0ff', '#c9efff'], far: '#93acd0', lights: 0, tint: null, ground: '#a7a59a' },
  sunset: { sky: ['#5b3c9c', '#ff8d5c', '#ffd27a'], far: '#7a5a9a', lights: 0.4, tint: 'rgba(255,120,60,0.10)', ground: '#8a7468' },
  night: { sky: ['#0b0e2b', '#2a2266'], far: '#1c1f45', lights: 1, tint: 'rgba(20,20,80,0.28)', ground: '#3d3a4a' }
};
const TODS = ['morning', 'noon', 'sunset', 'night'];
const APT = ['#e9c9a0', '#d8a48f', '#c9d3b8', '#f0e0b0', '#b8c7d9', '#e2b6b6', '#f3d7c2', '#cbb8d9'];
const SHOPS = ['BAKKAL', 'BERBER', 'EMLAK', 'KUAFÖR', 'ECZANE', 'SİMİT', 'ÇAY OCAĞI', 'TERZİ', 'KASAP', 'DÖNER', 'TEKEL', 'BÜFE', 'LOKANTA', 'ÇİÇEKÇİ'];

const Scene = {
  dist: 0, speed: 0, tod: 'morning', city: 'istanbul', roll: 0, shake: 0, shx: 0, shy: 0,
  sway: 0, swayV: 0, // shared strap/passenger sway driven by the bus force
  update(dt, F, targetSpeed) {
    this.speed = lerp(this.speed, targetSpeed, 1 - Math.exp(-dt * 1.2));
    this.dist += this.speed * dt * 900;
    // straps & passengers swing opposite to the force (they are pushed by it)
    this.swayV += (-this.sway * 26 + F * 0.05 - this.swayV * 2.8) * dt;
    this.sway += this.swayV * dt;
    this.sway = clamp(this.sway, -0.7, 0.7);
    this.door = lerp(this.door, this.doorT, 1 - Math.exp(-dt * 6));
    this.shake = Math.max(0, this.shake - dt * 2.5);
    const s = this.shake * this.shake * 22;
    this.shx = (Math.random() * 2 - 1) * s;
    this.shy = (Math.random() * 2 - 1) * s;
  },

  palette() { return PAL[this.tod] || PAL.morning; },

  // ---------- city through the windows ----------
  // draws an endlessly scrolling layer of fixed-width tiles
  layer(off, w, fn) {
    const first = Math.floor(off / w) - 1;
    for (let i = first; i < first + Math.ceil(VW / w) + 3; i++) fn(i, i * w - off, w);
  }
};

// ---------- people ----------
const SKINS = ['#f2c29b', '#e0a87e', '#c98a5e', '#f7d4b5', '#a8704a'];
const HEADSKIN = ['#eeb58c', '#dca074', '#e8b48e', '#f3c6a2', '#f0c09a', '#e6ac80', '#c98e62', '#dda57e', '#e9b592', '#dca880']; // hands match the rendered heads
const SHIRTS = ['#e2403a', '#3f7fd9', '#7a4fc9', '#3fae6a', '#ff8a1f', '#5a5a6e', '#d94f8c', '#2fb3b3', '#8b5e3c'];
const PANTS = ['#2f3e66', '#3c3c44', '#6b5a48', '#22303f', '#5c4a6e'];
const HAIRC = ['#2a1d14', '#4a2f1d', '#111', '#8a5a2b', '#d9d0c0', '#6e6e6e'];
function randomLook(kind) {
  const k = kind || pick(['man', 'man', 'woman', 'woman', 'student', 'uncle', 'teyze']);
  const L = { kind: k, skin: pick(SKINS), shirt: pick(SHIRTS), pants: pick(PANTS), hairCol: pick(HAIRC), acc: null, fat: rand(0.9, 1.25) };
  L.head = { man: pick([0, 1, 2]), woman: pick([3, 4]), student: pick([5, 6]), uncle: 7, teyze: pick([8, 9]) }[k];
  if (k === 'man') { L.hair = pick(['short', 'bald', 'short']); L.acc = pick([null, 'mustache', 'phone', 'glasses']); }
  if (k === 'woman') { L.hair = 'long'; L.acc = pick([null, 'phone', 'bag', 'glasses']); }
  if (k === 'student') { L.hair = pick(['short', 'long', 'cap']); L.acc = pick(['headphones', 'phone']); L.fat = 0.9; }
  if (k === 'uncle') { L.hair = 'flatcap'; L.acc = 'mustache'; L.hairCol = '#d9d0c0'; L.shirt = pick(['#6b5a48', '#5a5a6e', '#3c5a7a']); }
  if (k === 'teyze') { L.hair = 'scarf'; L.scarf = pick(['#c94f7c', '#4f8ac9', '#8e5cc9', '#d98a3a', '#3fa58a']); L.shirt = pick(['#6b4a7a', '#4a5a6e', '#7a3a3a', '#3a5a4a']); L.acc = pick(['glasses', null, 'bag']); L.fat = rand(1.1, 1.35); }
  return L;
}

