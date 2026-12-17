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
  drawCity() {
    const p = this.palette(), d = this.dist;
    // sky
    const gr = ctx.createLinearGradient(0, Y.winT, 0, Y.winB);
    p.sky.forEach((c, i) => gr.addColorStop(i / (p.sky.length - 1), c));
    ctx.fillStyle = gr; ctx.fillRect(0, Y.winT, VW, Y.winB - Y.winT);
    if (this.tod === 'night') { // stars + moon
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 40; i++) ctx.fillRect(hash(i) * VW, Y.winT + hash(i + 50) * 140, 2, 2);
      circle(VW * 0.7, Y.winT + 60, 22); ctx.fillStyle = '#fff6cf'; ctx.fill();
    } else if (this.tod === 'sunset') {
      circle(VW * 0.3, Y.winB - 90, 46); ctx.fillStyle = 'rgba(255,230,150,0.9)'; ctx.fill();
    } else {
      // drifting clouds
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 4; i++) {
        const x = ((hash(i) * 1400 - d * 0.03) % 1400 + 1400) % 1400 - 200;
        const y = Y.winT + 30 + hash(i + 9) * 60;
        ellipse(x, y, 60, 18); ctx.fill(); ellipse(x + 30, y - 12, 34, 18); ctx.fill();
      }
    }
    const horizon = Y.winB - 40;
    // far skyline (+ minarets / Atakule)
    this.layer(d * 0.12, 110, (i, x, w) => {
      const h = 70 + hash(i) * 120;
      ctx.fillStyle = p.far;
      ctx.fillRect(x, horizon - h, w - 6, h + 40);
      const r = hash(i + 0.37);
      if (r < 0.18 && this.city !== 'ankara') { // mosque silhouette
        ellipse(x + w / 2, horizon - h, w * 0.35, w * 0.3); ctx.fill();
        ctx.fillRect(x + 6, horizon - h - 110, 9, 110);
        ctx.beginPath(); ctx.moveTo(x + 4, horizon - h - 110); ctx.lineTo(x + 10.5, horizon - h - 150); ctx.lineTo(x + 17, horizon - h - 110); ctx.fill();
      } else if (r > 0.94 && this.city === 'ankara') { // Atakule
        ctx.fillRect(x + w / 2 - 8, horizon - h - 160, 16, 160);
        ellipse(x + w / 2, horizon - h - 165, 30, 16); ctx.fill();
      }
      if (p.lights) {
        ctx.fillStyle = 'rgba(255,220,120,' + (0.5 * p.lights) + ')';
        for (let k = 0; k < 6; k++) if (hash(i * 9 + k) > 0.55) ctx.fillRect(x + 8 + (k % 3) * 28, horizon - h + 14 + (k / 3 | 0) * 30, 8, 10);
      }
    });
    // sea for İzmir
    if (this.city === 'izmir') {
      ctx.fillStyle = this.tod === 'night' ? '#1c2b5a' : '#3d8fd1';
      ctx.fillRect(0, horizon - 30, VW, 30);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (let i = 0; i < 12; i++) ctx.fillRect(((i * 97 - d * 0.2) % VW + VW) % VW, horizon - 20 + (i % 3) * 6, 26, 3);
    }
    // mid layer: apartments with balconies, shops, dishes, laundry
    this.layer(d * 0.45, 210, (i, x, w) => {
      if (this.city === 'izmir' && hash(i + 3) < 0.5) { this.palm(x + w / 2, horizon + 30, 1.1); return; }
      const h = 160 + hash(i + 1) * 130, col = APT[Math.floor(hash(i + 2) * APT.length)];
      const bx = x + 8, bw = w - 16, top = horizon + 30 - h;
      rr(bx, top, bw, h + 20, 6); fillStroke(col, 4, 'rgba(43,29,68,0.55)');
      ctx.fillStyle = shade(col, -0.25); ctx.fillRect(bx - 6, top - 10, bw + 12, 14); // roof edge
      const floors = Math.floor((h - 60) / 46);
      for (let f = 0; f < floors; f++) {
        const fy = top + 18 + f * 46;
        for (let k = 0; k < 3; k++) {
          const wx = bx + 14 + k * (bw - 28) / 3;
          const lit = p.lights && hash(i * 31 + f * 7 + k) > 0.45;
          ctx.fillStyle = lit ? '#ffd879' : (this.tod === 'night' ? '#2c3160' : '#6f8fb8');
          ctx.fillRect(wx, fy, (bw - 28) / 3 - 12, 24);
        }
        if (hash(i * 5 + f) > 0.5) { ctx.fillStyle = shade(col, -0.35); ctx.fillRect(bx + 4, fy + 26, bw - 8, 6); } // balcony
        if (hash(i * 13 + f) > 0.86) { // laundry line
          line(bx + 10, fy + 30, bx + bw - 10, fy + 30, 1.5, '#555');
          ['#e2403a', '#fff', '#3fc1ff'].forEach((c, q) => { ctx.fillStyle = c; ctx.fillRect(bx + 20 + q * 22, fy + 30, 12, 14); });
        }
      }
      if (hash(i + 7) > 0.5) { // satellite dish
        circle(bx + bw - 20, top - 16, 11); ctx.fillStyle = '#eee'; ctx.fill(); ctx.strokeStyle = '#777'; ctx.lineWidth = 2; ctx.stroke();
      }
      // shop at street level
      const shop = SHOPS[Math.floor(hash(i + 11) * SHOPS.length)];
      ctx.fillStyle = shade(col, -0.45); ctx.fillRect(bx, horizon - 18, bw, 48);
      ctx.fillStyle = hash(i + 12) > 0.5 ? '#e2403a' : '#1f4fa8'; ctx.fillRect(bx + 4, horizon - 30, bw - 8, 18);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(shop, bx + bw / 2, horizon - 21);
    });
    // sidewalk
    ctx.fillStyle = p.ground; ctx.fillRect(0, horizon + 26, VW, Y.winB - horizon);
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    for (let x = -((d * 1.0) % 60); x < VW; x += 60) ctx.fillRect(x, horizon + 26, 3, 20);
    // near layer: trees, lamp posts, bus-stop poles, cats
    this.layer(d * 1.0, 330, (i, x, w) => {
      const r = hash(i + 21);
      const bx = x + w * 0.3;
      if (this.city === 'izmir' && r < 0.4) { this.palm(bx, Y.winB + 10, 1.6); return; }
      if (r < 0.45) { // tree
        ctx.fillStyle = '#6b4a2f'; ctx.fillRect(bx - 8, Y.winB - 120, 16, 140);
        ctx.fillStyle = this.tod === 'night' ? '#1f4a35' : '#3e9e4f';
        circle(bx, Y.winB - 170, 70); ctx.fill(); circle(bx - 50, Y.winB - 130, 46); ctx.fill(); circle(bx + 50, Y.winB - 135, 50); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.12)'; circle(bx - 20, Y.winB - 195, 30); ctx.fill();
      } else if (r < 0.7) { // lamp post
        ctx.fillStyle = '#4a4a5a'; ctx.fillRect(bx - 5, Y.winB - 260, 10, 280);
        ctx.fillRect(bx - 5, Y.winB - 260, 60, 8);
        ellipse(bx + 55, Y.winB - 250, 18, 8); ctx.fillStyle = p.lights ? '#ffe9a0' : '#ddd'; ctx.fill();
      } else if (r < 0.8) { // street cat on a wall
        ctx.fillStyle = '#9a8f80'; ctx.fillRect(bx - 60, Y.winB - 30, 140, 40);
        ctx.fillStyle = hash(i) > 0.5 ? '#f0a030' : '#333';
        ellipse(bx, Y.winB - 44, 22, 14); ctx.fill(); circle(bx + 20, Y.winB - 58, 11); ctx.fill();
        ctx.beginPath(); ctx.moveTo(bx + 13, Y.winB - 66); ctx.lineTo(bx + 15, Y.winB - 78); ctx.lineTo(bx + 21, Y.winB - 68); ctx.fill();
        ctx.beginPath(); ctx.moveTo(bx + 22, Y.winB - 67); ctx.lineTo(bx + 28, Y.winB - 78); ctx.lineTo(bx + 30, Y.winB - 64); ctx.fill();
      }
    });
    if (p.tint) { ctx.fillStyle = p.tint; ctx.fillRect(0, Y.winT, VW, Y.winB - Y.winT); }
    // motion blur streaks when fast
    if (this.speed > 0.55) {
      ctx.fillStyle = 'rgba(255,255,255,' + ((this.speed - 0.55) * 0.5) + ')';
      for (let i = 0; i < 7; i++) ctx.fillRect(((hash(i) * VW - d * 1.6) % VW + VW) % VW, Y.winT + 40 + hash(i + 3) * 220, 120, 3);
    }
  },
  palm(x, y, s) {
    ctx.strokeStyle = '#7a5a36'; ctx.lineWidth = 12 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 10 * s, y - 100 * s, x - 5 * s, y - 190 * s); ctx.stroke();
    ctx.fillStyle = this.tod === 'night' ? '#1f4a35' : '#2f9a55';
    for (let k = 0; k < 6; k++) {
      ctx.save(); ctx.translate(x - 5 * s, y - 190 * s); ctx.rotate(k / 6 * TAU + 0.3);
      ellipse(45 * s, 0, 50 * s, 12 * s); ctx.fill(); ctx.restore();
    }
  },
  // draws an endlessly scrolling layer of fixed-width tiles
  layer(off, w, fn) {
    const first = Math.floor(off / w) - 1;
    for (let i = first; i < first + Math.ceil(VW / w) + 3; i++) fn(i, i * w - off, w);
  }
};

// ---------- people ----------
const SKINS = ['#f2c29b', '#e0a87e', '#c98a5e', '#f7d4b5', '#a8704a'];
const SHIRTS = ['#e2403a', '#3f7fd9', '#7a4fc9', '#3fae6a', '#ff8a1f', '#5a5a6e', '#d94f8c', '#2fb3b3', '#8b5e3c'];
const PANTS = ['#2f3e66', '#3c3c44', '#6b5a48', '#22303f', '#5c4a6e'];
const HAIRC = ['#2a1d14', '#4a2f1d', '#111', '#8a5a2b', '#d9d0c0', '#6e6e6e'];
function randomLook(kind) {
  const k = kind || pick(['man', 'man', 'woman', 'woman', 'student', 'uncle', 'teyze']);
  const L = { kind: k, skin: pick(SKINS), shirt: pick(SHIRTS), pants: pick(PANTS), hairCol: pick(HAIRC), acc: null, fat: rand(0.9, 1.25) };
  if (k === 'man') { L.hair = pick(['short', 'bald', 'short']); L.acc = pick([null, 'mustache', 'phone', 'glasses']); }
  if (k === 'woman') { L.hair = 'long'; L.acc = pick([null, 'phone', 'bag', 'glasses']); }
  if (k === 'student') { L.hair = pick(['short', 'long', 'cap']); L.acc = pick(['headphones', 'phone']); L.fat = 0.9; }
  if (k === 'uncle') { L.hair = 'flatcap'; L.acc = 'mustache'; L.hairCol = '#d9d0c0'; L.shirt = pick(['#6b5a48', '#5a5a6e', '#3c5a7a']); }
  if (k === 'teyze') { L.hair = 'scarf'; L.scarf = pick(['#c94f7c', '#4f8ac9', '#8e5cc9', '#d98a3a', '#3fa58a']); L.shirt = pick(['#6b4a7a', '#4a5a6e', '#7a3a3a', '#3a5a4a']); L.acc = pick(['glasses', null, 'bag']); L.fat = rand(1.1, 1.35); }
  return L;
}

// front-facing cartoon person; feet at (x,y), scale s, lean ang, opts: hold (rail hand), face, walk phase, sit
function drawPerson(x, y, s, L, ang, o) {
  o = o || {};
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const fat = L.fat || 1;
  const walk = o.walk || 0;
  const legH = o.sit ? 0 : 200, torsoH = 170, bw = 92 * fat;
  if (!o.sit) { ctx.fillStyle = 'rgba(0,0,0,0.28)'; ellipse(0, 6, 80 * fat, 14); ctx.fill(); }
  // legs
  if (o.sit) {
    // seated: hips on cushion; knees toward camera; shins down to floor
    ctx.fillStyle = L.pants;
    rr(-bw / 2 + 4, -40, bw / 2 - 6, 70, 18); fillStroke(L.pants, 5);
    rr(4, -40, bw / 2 - 6, 70, 18); fillStroke(L.pants, 5);
    line(-bw / 4, 20, -bw / 4 - 4, 110, 30, INK); line(-bw / 4, 20, -bw / 4 - 4, 110, 22, L.pants);
    line(bw / 4, 20, bw / 4 + 4, 110, 30, INK); line(bw / 4, 20, bw / 4 + 4, 110, 22, L.pants);
    ellipse(-bw / 4 - 10, 118, 24, 11); fillStroke('#2b2b33', 4); ellipse(bw / 4 + 10, 118, 24, 11); fillStroke('#2b2b33', 4);
  } else {
    const st = Math.sin(walk) * 26, lift = Math.max(0, Math.cos(walk)) * 14, lift2 = Math.max(0, -Math.cos(walk)) * 14;
    limb(-22, -legH, -34 + st, -lift, 105, 105, -1, 30, L.pants);
    limb(22, -legH, 34 - st, -lift2, 105, 105, 1, 30, L.pants);
    ellipse(-40 + st, -lift, 28, 13); fillStroke('#2b2b33', 4);
    ellipse(40 - st, -lift2, 28, 13); fillStroke('#2b2b33', 4);
  }
  // upper body leans around the hips
  ctx.translate(0, -legH);
  ctx.rotate(ang);
  const sy = -torsoH;
  // torso
  ctx.beginPath();
  ctx.moveTo(-bw / 2 + 6, 8); ctx.lineTo(-bw / 2 - 4, sy + 30);
  ctx.quadraticCurveTo(-bw / 2, sy, -bw / 4, sy - 4); ctx.lineTo(bw / 4, sy - 4);
  ctx.quadraticCurveTo(bw / 2, sy, bw / 2 + 4, sy + 30); ctx.lineTo(bw / 2 - 6, 8); ctx.closePath();
  fillStroke(L.kind === 'teyze' ? L.shirt : L.shirt, 6);
  if (L.kind === 'teyze') { ctx.fillStyle = 'rgba(255,255,255,0.18)'; for (let k = 0; k < 6; k++) { circle(-bw / 3 + (k % 3) * bw / 3, sy + 40 + (k / 3 | 0) * 60, 7); ctx.fill(); } }
  // arms
  const shL = [-bw / 2 + 4, sy + 18], shR = [bw / 2 - 4, sy + 18];
  if (o.hold) {
    // right hand up to the rail (in local space, approximated)
    const hy = Math.max(sy - 175, (Y.rail + 125 - y) / s + legH);
    limb(shR[0], shR[1], shR[0] + 22, hy, 95, 95, 1, 24, L.shirt);
    circle(shR[0] + 22, hy, 14); fillStroke(L.skin, 4);
  } else {
    const sw = Math.sin(walk) * 0.5;
    const hx = shR[0] + 16 + Math.sin(sw) * 50, hyy = shR[1] + 150;
    limb(shR[0], shR[1], hx, hyy, 80, 80, -1, 24, L.shirt);
    circle(hx, hyy, 14); fillStroke(L.skin, 4);
  }
  const panic = o.face === 'o';
  const lhx = shL[0] - (panic ? 60 : 14) - Math.sin(walk) * 30, lhy = shL[1] + (panic ? -40 : 150);
  limb(shL[0], shL[1], lhx, lhy, 80, 80, 1, 24, L.shirt);
  circle(lhx, lhy, 14); fillStroke(L.skin, 4);
  if (L.acc === 'phone' && !panic) { rr(lhx - 12, lhy - 32, 24, 38, 5); fillStroke('#222', 3); ctx.fillStyle = '#7fd4ff'; ctx.fillRect(lhx - 8, lhy - 28, 16, 26); }
  if (L.acc === 'bag') { rr(lhx - 26, lhy + 4, 52, 44, 10); fillStroke('#b5651d', 4); }
  // head
  const hy = sy - 52, hr = 46;
  if (L.hair === 'long') { rr(-hr - 6, hy - hr + 4, hr * 2 + 12, hr * 2 + 26, 30); fillStroke(L.hairCol, 5); }
  if (L.hair === 'scarf') { ellipse(0, hy + 6, hr + 14, hr + 18); fillStroke(L.scarf, 6); }
  circle(0, hy, hr); fillStroke(L.skin, 6);
  if (L.hair === 'scarf') {
    ctx.save(); circle(0, hy, hr + 2); ctx.clip();
    ctx.fillStyle = L.scarf; ctx.fillRect(-hr - 4, hy - hr - 4, hr * 2 + 8, 34);
    ctx.fillStyle = 'rgba(255,255,255,0.4)'; for (let k = 0; k < 4; k++) { circle(-30 + k * 20, hy - hr + 14, 4); ctx.fill(); }
    ctx.restore();
    ctx.beginPath(); ctx.arc(0, hy + 4, hr + 6, Math.PI * 1.05, Math.PI * 1.95); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  }
  if (L.hair === 'short' || L.hair === 'long') { ctx.beginPath(); ctx.arc(0, hy - 6, hr + 2, Math.PI * 1.05, Math.PI * 1.95); ctx.lineTo(hr * 0.6, hy - hr * 0.55); ctx.quadraticCurveTo(0, hy - hr * 0.3, -hr * 0.8, hy - hr * 0.5); ctx.closePath(); fillStroke(L.hairCol, 5); }
  if (L.hair === 'cap') { ctx.beginPath(); ctx.arc(0, hy - 8, hr + 2, Math.PI, TAU); ctx.closePath(); fillStroke('#e2403a', 5); rr(-hr - 4, hy - 14, hr * 2 + 30, 12, 6); fillStroke('#e2403a', 4); }
  if (L.hair === 'flatcap') { ellipse(0, hy - hr * 0.55, hr + 10, 22); fillStroke('#6b5a48', 5); }
  if (L.hair === 'bald') { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ellipse(-14, hy - 28, 14, 8); ctx.fill(); }
  // face
  const ey = hy - 4;
  if (o.face === 'o') {
    circle(-16, ey, 10); fillStroke('#fff', 3); circle(16, ey, 10); fillStroke('#fff', 3);
    ctx.fillStyle = INK; circle(-16, ey, 4); ctx.fill(); circle(16, ey, 4); ctx.fill();
    ellipse(0, hy + 24, 9, 12); fillStroke('#7a2030', 3);
  } else if (o.face === 'angry') {
    ctx.fillStyle = INK; circle(-16, ey, 5); ctx.fill(); circle(16, ey, 5); ctx.fill();
    line(-28, ey - 16, -6, ey - 8, 5, INK); line(28, ey - 16, 6, ey - 8, 5, INK);
    line(-12, hy + 26, 12, hy + 22, 5, INK);
  } else {
    ctx.fillStyle = INK; circle(-16, ey, 5); ctx.fill(); circle(16, ey, 5); ctx.fill();
    ctx.beginPath(); ctx.arc(0, hy + 14, 14, 0.25, Math.PI - 0.25); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  }
  if (L.acc === 'glasses') { circle(-16, ey, 14); circle(16, ey, 14); ctx.lineWidth = 4; ctx.strokeStyle = '#333'; ctx.stroke(); line(-2, ey, 2, ey, 4, '#333'); }
  if (L.acc === 'mustache') { ellipse(-10, hy + 12, 14, 6, -0.2); ctx.fillStyle = L.hairCol === '#d9d0c0' ? '#bbb' : '#2a1d14'; ctx.fill(); ellipse(10, hy + 12, 14, 6, 0.2); ctx.fill(); }
  if (L.acc === 'headphones') { ctx.beginPath(); ctx.arc(0, hy, hr + 6, Math.PI * 1.1, Math.PI * 1.9); ctx.lineWidth = 8; ctx.strokeStyle = '#222'; ctx.stroke(); rr(-hr - 12, hy - 12, 16, 30, 6); fillStroke('#e2403a', 3); rr(hr - 4, hy - 12, 16, 30, 6); fillStroke('#e2403a', 3); }
  ctx.restore();
}

// teyze's tartan shopping trolley
function drawCart(x, y, s, wheelRot) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  line(-30, -250, -20, -90, 8, '#555');
  rr(-55, -230, 110, 160, 18); fillStroke('#c0392b', 5);
  ctx.save(); rr(-55, -230, 110, 160, 18); ctx.clip();
  for (let k = -2; k < 6; k++) { ctx.fillStyle = 'rgba(30,60,30,0.45)'; ctx.fillRect(-55 + k * 26, -230, 10, 160); ctx.fillRect(-55, -230 + k * 30, 110, 9); }
  ctx.restore();
  // leeks and tomatoes sticking out
  line(-20, -230, -34, -300, 9, '#3fae6a'); line(10, -232, 18, -296, 9, '#3fae6a');
  circle(30, -236, 16); fillStroke('#e2403a', 4); circle(-4, -240, 13); fillStroke('#ff8a1f', 4);
  ctx.save(); ctx.translate(-28, -40); ctx.rotate(wheelRot); circle(0, 0, 26); fillStroke('#333', 5); line(-18, 0, 18, 0, 4, '#888'); ctx.restore();
  ctx.save(); ctx.translate(28, -40); ctx.rotate(wheelRot); circle(0, 0, 26); fillStroke('#333', 5); line(-18, 0, 18, 0, 4, '#888'); ctx.restore();
  ctx.restore();
}
