// ===================== path-traced sprites: bus interior, city, passengers =====================
// 1 model unit = 100 scene pixels; every picture is orthographic, so parts line up like a real set.
const TODK = ['morning', 'noon', 'sunset', 'night'];
const ART = [].concat(...Array.from({ length: 10 }, (_, k) => [0, 1, 2].map(m => 'hd' + k + '_' + m)), [0, 1, 3, 4, 5].map(m => 'hero_' + m),
  ['shirt', 'coat', 'tee', 'hoodie'].map(n => 'tor_' + n), 'limb_cloth limb_jean hand_open hand_fist shoe_black shoe_red lap pack phone bag cart wheel bay_a bay_b ceil doorf doorl floor seatb_bus seatc_bus seatb_met seatc_met pole rail pod flange loop band bellow turn lcd apt0 apt1 apt2 apt3 shopf0 shopf1 shopf2 tree palm slamp streetcat0 streetcat1 car_red car_taxi car_white car_blue mosque tower far pave'.split(' '), TODK.map(t => 'sky_' + t));
const rgb = h => { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
const tinted = (n, hex, k = 1.16) => Img.tint(n, rgb(hex).map(v => v * k + 6));
const skinned = (n, hex) => { const c = rgb(hex); return Img.tint(n, [c[0] * 1.30, c[1] * 1.20, c[2] * 1.16]); };
/** Sprite centred at cx,cy, size in model units, k = px per unit. */
const spr = (n, cx, cy, w, h, k = 100) => Img.at(ctx, n, cx, cy, w * k, h * k);
function softShadow(x, y, rx, ry, a) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(.55, `rgba(0,0,0,${a * .55})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(-rx, -rx, rx * 2, rx * 2); ctx.restore();
}

Object.assign(Scene, {
  // ---------- the street outside ----------
  drawCity() {
    const p = this.palette(), d = this.dist, night = this.tod === 'night', T = Y.winT - 30, B = Y.floor + 4;
    const sky = Img.get('sky_' + this.tod), sw = Math.max(VW, 760), sh = sw * 520 / 1100;
    if (sky) ctx.drawImage(sky, (VW - sw) / 2 - ((d * .004) % 1), T - Math.max(0, sh - 330) * .55, sw, sh);
    const base = 552;
    // skyline in the haze
    this.layer(d * .05, 924, (i, x) => { ctx.globalAlpha = night ? .9 : .72; if (night) ctx.filter = 'none'; spr('far', x + 462, base - 90, 13.2, 2.8, 70); ctx.globalAlpha = 1; });
    this.layer(d * .09, 620, (i, x) => {
      const r = hash(i + .37);
      if (this.city === 'ankara') { if (r > .45) spr('tower', x + 200, base - 130, 1.6, 4.2, 74); } else if (r < .62) spr('mosque', x + 230, base - 92, 5.4, 4.2, 58);
    });
    const hz = ctx.createLinearGradient(0, base - 230, 0, base); const hc = { morning: '255,232,200', noon: '205,230,246', sunset: '255,150,96', night: '30,30,80' }[this.tod];
    hz.addColorStop(0, `rgba(${hc},0)`); hz.addColorStop(1, `rgba(${hc},.75)`); ctx.fillStyle = hz; ctx.fillRect(0, base - 230, VW, 240);
    if (this.city === 'izmir') { // the gulf along the Kordon
      const g = ctx.createLinearGradient(0, base - 62, 0, base); g.addColorStop(0, night ? '#1a2a58' : this.tod === 'sunset' ? '#c8705c' : '#5aa6cc'); g.addColorStop(1, night ? '#0c1636' : this.tod === 'sunset' ? '#5a3c68' : '#1c6a98');
      ctx.fillStyle = g; ctx.fillRect(0, base - 62, VW, 70); ctx.fillStyle = 'rgba(255,255,255,.35)';
      for (let i = 0; i < 46; i++) { const f = hash(i * 1.7); ctx.globalAlpha = .3 + .7 * Math.abs(Math.sin(performance.now() / 700 + i)); ctx.fillRect(((hash(i) * 1200 - d * (.1 + f * .12)) % VW + VW) % VW, base - 58 + f * 52, 8 + f * 26, 1.6); } ctx.globalAlpha = 1;
    }
    // apartment blocks with shops at street level
    const K = 66;
    this.layer(d * .45, 142, (i, x) => {
      const h1 = hash(i + 3);
      if (this.city === 'izmir' && h1 < .5) { if (h1 < .3) spr('palm', x + 70, base - 100, 10, 10.4, 22); return; }
      const a = Math.floor(hash(i + 2) * 4), cx = x + 71; spr('apt' + a, cx, base - 2.3 * K, 2.1, 4.7, K);
      if (night || this.tod === 'sunset') {
        ctx.globalCompositeOperation = 'source-over'; if (night) { ctx.fillStyle = 'rgba(12,14,46,.62)'; ctx.fillRect(cx - .97 * K, base - 4.4 * K, 1.94 * K, 4.4 * K); }
        ctx.globalCompositeOperation = 'lighter';
        for (let f = 0; f < 5; f++) for (let k = -1; k < 2; k++) if (hash(i * 31 + f * 7 + k) > (night ? .42 : .74)) { const q = hash(i * 3 + f + k * 9); ctx.fillStyle = q > .8 ? 'rgba(120,170,255,.75)' : `rgba(255,${170 + q * 50 | 0},90,.8)`; ctx.fillRect(cx + (k * .56 - .165) * K, base - (.95 + .62 * f + .50) * K, .33 * K, .39 * K); }
        ctx.globalCompositeOperation = 'source-over';
      }
      const s = Math.floor(hash(i + 11) * SHOPS.length); spr('shopf' + (Math.floor(hash(i + 12) * 3)), cx, base - .45 * K, 2.1, 1.05, K * 1.02);
      ctx.fillStyle = '#fff'; ctx.font = 'bold ' + (K * .15) + 'px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(SHOPS[s], cx, base - .785 * K, 1.7 * K);
    });
    // road, cars
    let g = ctx.createLinearGradient(0, base - 2, 0, 690); g.addColorStop(0, night ? '#20222c' : '#7d7a74'); g.addColorStop(.12, night ? '#1a1b22' : '#55565a'); g.addColorStop(1, night ? '#121319' : '#3c3d42');
    ctx.fillStyle = g; ctx.fillRect(0, base - 2, VW, 150); ctx.fillStyle = night ? '#4a4840' : '#cfcabc'; ctx.fillRect(0, base - 3, VW, 5);
    ctx.fillStyle = night ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.75)'; for (let x = -((d * .8) % 150); x < VW; x += 150) ctx.fillRect(x, 640, 76, 5);
    this.layer(d * .66 - performance.now() * .05, 560, (i, x) => {
      if (hash(i + 77) < .3) return; const n = ['red', 'taxi', 'white', 'blue'][Math.floor(hash(i + 5) * 4)]; softShadow(x + 180, 622, 130, 10, .5); spr('car_' + n, x + 180, 566, 4, 1.6, 62);
      if (night) { ctx.globalCompositeOperation = 'lighter'; const q = ctx.createRadialGradient(x + 290, 580, 0, x + 290, 580, 120); q.addColorStop(0, 'rgba(255,240,200,.7)'); q.addColorStop(.12, 'rgba(255,230,170,.25)'); q.addColorStop(1, 'rgba(255,220,150,0)'); ctx.fillStyle = q; ctx.fillRect(x + 170, 460, 240, 240); ctx.globalCompositeOperation = 'source-over'; }
    });
    // our side of the street
    const pv = Img.get('pave'); if (pv) this.layer(d, 660, (i, x) => ctx.drawImage(pv, 0, 0, pv.width, pv.height * .62, x, 690, 661, B - 690));
    this.layer(d, 330, (i, x) => {
      const r = hash(i + 21), bx = x + 100;
      if (this.city === 'izmir' && r < .4) { softShadow(bx, 740, 60, 10, .4); spr('palm', bx, 520, 10, 10.4, 48); return; }
      if (r < .45) { softShadow(bx, 742, 90, 12, .45); spr('tree', bx, 560, 2.3, 3.7, 100 + hash(i) * 22); }
      else if (r < .7) {
        softShadow(bx, 742, 40, 7, .4); spr('slamp', bx + 34, 560, 1.4, 3.5, 112);
        if (p.lights) { const q = ctx.createRadialGradient(bx + 90, 452, 0, bx + 90, 452, 150); q.addColorStop(0, 'rgba(255,238,180,.95)'); q.addColorStop(.08, 'rgba(255,214,130,.45)'); q.addColorStop(1, 'rgba(255,200,100,0)'); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = q; ctx.fillRect(bx - 60, 302, 300, 300); ctx.globalCompositeOperation = 'source-over'; }
      } else if (r < .8) { const wy = 540; ctx.fillStyle = '#8d857a'; g = ctx.createLinearGradient(0, wy, 0, 745); g.addColorStop(0, '#c4bcae'); g.addColorStop(.08, '#988f82'); g.addColorStop(1, '#6a6258'); ctx.fillStyle = g; ctx.fillRect(bx - 90, wy, 210, 205); for (let k = 0; k < 6; k++) { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(bx - 90, wy + 14 + k * 34, 210, 2); for (let q = 0; q < 4; q++) ctx.fillRect(bx - 90 + ((k % 2) * 26 + q * 54) % 210, wy + 14 + k * 34, 2, 34); } spr('streetcat' + (hash(i) > .5 ? 0 : 1), bx + 10, wy - 30, 4.6, 4.4, 20); }
    });
    if (night) { ctx.fillStyle = 'rgba(8,10,40,.30)'; ctx.fillRect(0, T, VW, B - T); } else if (p.tint) { ctx.fillStyle = 'rgba(255,110,50,.16)'; ctx.fillRect(0, T, VW, B - T); }
    if (this.speed > .5) { ctx.fillStyle = `rgba(255,255,255,${(this.speed - .5) * .16})`; for (let i = 0; i < 9; i++) ctx.fillRect(((hash(i) * VW * 1.4 - d * 1.7) % (VW * 1.4) + VW * 1.4) % (VW * 1.4) - 200, Y.winT + 30 + hash(i + 3) * 240, 190, 1.6); }
  },

  // ---------- the bus ----------
  drawBack() {
    const top = -OY - 20, lit = this.palette().lights > .5, wins = this.windows(), dr = this.doorRect(), met = this.veh === 'metrobus';
    ctx.save(); ctx.beginPath(); ctx.rect(0, Y.winT - 8, VW, Y.winB - Y.winT + 16); ctx.rect(dr[0] - 4, dr[1] - 4, dr[2] + 8, dr[3] + 10); ctx.clip(); this.drawCity(); ctx.restore();
    // ceiling, then the wall bays with their real window openings
    const ce = Img.get('ceil'); if (ce) for (let x = -20; x < VW; x += 330) { ctx.drawImage(ce, 0, 0, ce.width, 3, x, top, 331, -30 - top + 1); ctx.drawImage(ce, x, -30, 331, 262); }
    if (top < -30) { const g = ctx.createLinearGradient(0, top, 0, -30); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,.10)'); ctx.fillStyle = g; ctx.fillRect(0, top, VW, -30 - top); }
    wins.forEach((w, i) => { const im = Img.get(i % 3 === 1 ? 'bay_b' : 'bay_a'); if (im) ctx.drawImage(im, w[0] - 15.5, 230, 331, 650); });
    // glass: sky sheen and fine streaks
    wins.concat([[dr[0], dr[1] + 20, 0, 0]]).forEach(w => { if (!w[2]) return; ctx.save(); rr(w[0] + 6, w[1] + 6, w[2] - 12, w[3] - 12, 12); ctx.clip(); const g = ctx.createLinearGradient(w[0], w[1], w[0] + w[2] * .9, w[1] + w[3]); g.addColorStop(0, 'rgba(255,255,255,.26)'); g.addColorStop(.22, 'rgba(255,255,255,.05)'); g.addColorStop(.38, 'rgba(255,255,255,.17)'); g.addColorStop(.40, 'rgba(255,255,255,.02)'); g.addColorStop(1, 'rgba(120,170,190,.10)'); ctx.fillStyle = g; ctx.fillRect(w[0], w[1], w[2], w[3]); ctx.restore(); });
    // floor
    const fl = Img.get('floor'), fb = VH - OY + 20; if (fl) { let k = 0; for (let y = Y.floor; y < fb; y += 500) for (let x = -80; x < VW; x += 660, k++) { ctx.save(); ctx.translate(x + 330, y); if (k % 2) ctx.scale(-1, 1); ctx.drawImage(fl, -331, 0, 662, 500); ctx.restore(); } }
    let g = ctx.createLinearGradient(0, Y.floor, 0, fb); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(.10, 'rgba(0,0,0,.12)'); g.addColorStop(.6, 'rgba(0,0,0,.10)'); g.addColorStop(1, 'rgba(0,0,0,.6)'); ctx.fillStyle = g; ctx.fillRect(0, Y.floor, VW, fb - Y.floor);
    // daylight falling through the windows onto the floor
    if (!lit) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; { const q = ctx.createLinearGradient(0, Y.floor + 20, 0, Y.floor + 230), c = this.tod === 'sunset' ? '255,130,50' : '255,236,200'; q.addColorStop(0, `rgba(${c},0)`); q.addColorStop(.25, `rgba(${c},.15)`); q.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = q; } const off = this.roll * 300; wins.forEach(w => { ctx.beginPath(); ctx.moveTo(w[0] + 30 + off, Y.floor + 30); ctx.lineTo(w[0] + w[2] - 10 + off, Y.floor + 30); ctx.lineTo(w[0] + w[2] + 90 + off, Y.floor + 230); ctx.lineTo(w[0] + 130 + off, Y.floor + 230); ctx.fill(); }); ctx.restore(); }
    this.drawDoor(dr);
    // yellow tread edge at the door
    g = ctx.createLinearGradient(0, Y.floor, 0, Y.floor + 14); g.addColorStop(0, '#ffd84a'); g.addColorStop(1, '#b47e06'); ctx.fillStyle = g; ctx.fillRect(dr[0], Y.floor + 1, dr[2], 13); ctx.fillStyle = 'rgba(0,0,0,.55)'; for (let x = dr[0] + 4; x < dr[0] + dr[2] - 6; x += 15) ctx.fillRect(x, Y.floor + 2, 6, 11);
    if (met) this.drawBellows();
    // next-stop display
    const sx = VW * .62, sy = Y.ceil - 66; spr('lcd', sx, sy - 16, 2.5, 1.1, 96);
    ctx.save(); ctx.beginPath(); ctx.rect(sx - 97, sy - 20, 194, 40); ctx.clip(); if (met) { ctx.fillStyle = '#0a3c86'; ctx.fillRect(sx - 97, sy - 20, 194, 40); }
    ctx.font = 'bold 21px Courier New, monospace'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = met ? '#fff' : '#ffa21a'; ctx.shadowColor = met ? '#8fc4ff' : '#ff7a00'; ctx.shadowBlur = 8;
    const msg = (typeof G !== 'undefined' && G.state !== 'menu' ? 'SONRAKİ DURAK: ' + G.stopName(G.stop).toLocaleUpperCase('tr') : 'İYİ YOLCULUKLAR') + '     ', w = ctx.measureText(msg).width; ctx.fillText(msg + msg, sx - 95 - (performance.now() / 18) % w, sy); ctx.restore();
    // stickers
    const ws = wins.slice().sort((a, b) => a[0] - b[0]), w0 = ws.find(w => w[0] > dr[0]) || ws[0];
    const label = (x, bw, bg, fg, t) => { ctx.fillStyle = 'rgba(0,0,0,.25)'; rr(x + 1, Y.ceil + 10, bw, 21, 4); ctx.fill(); ctx.fillStyle = bg; rr(x, Y.ceil + 8, bw, 21, 4); ctx.fill(); ctx.font = 'bold 13px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = fg; ctx.fillText(t, x + bw / 2, Y.ceil + 19.5); };
    label(w0[0] + 25, 250, '#f4f4f2', '#b81820', 'ŞOFÖRLE KONUŞMAK YASAKTIR'); if (ws[2]) label(ws[2][0] + 35, 230, '#1a4a9c', '#fff', 'YAŞLI • ENGELLİ • HAMİLE');
    if (lit) { g = ctx.createLinearGradient(0, 40, 0, Y.floor); g.addColorStop(0, 'rgba(255,250,235,.16)'); g.addColorStop(.5, 'rgba(255,250,235,0)'); ctx.fillStyle = g; ctx.fillRect(0, 40, VW, Y.floor); }
  },
  drawDoor(dr) {
    const [x, y, w, h] = dr, lf = Img.get('doorl'), open = this.door * (w / 2 - 14); if (!lf) return;
    ctx.save(); ctx.beginPath(); ctx.rect(x - 3, y - 14, w + 6, h + 18); ctx.clip();
    [[x + w / 4 - open, 1], [x + w * 3 / 4 + open, -1]].forEach(([cx, s]) => { ctx.save(); ctx.translate(cx, Y.floor - 320); ctx.scale(s, 1); ctx.fillStyle = 'rgba(150,195,205,.13)'; ctx.fillRect(-52, -308, 104, 600); ctx.drawImage(lf, -65, -322, 130, 642); const g = ctx.createLinearGradient(-50, -300, 50, 0); g.addColorStop(0, 'rgba(255,255,255,.25)'); g.addColorStop(.4, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(-50, -305, 100, 300); ctx.restore(); });
    ctx.restore(); spr('doorf', x + w / 2, Y.floor - 345, 3.1, 7.1);
    if (this.door > .05 && Math.floor(performance.now() / 250) % 2) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const q = ctx.createRadialGradient(x + w / 2, Y.floor - 686, 0, x + w / 2, Y.floor - 686, 46); q.addColorStop(0, 'rgba(255,90,60,1)'); q.addColorStop(.2, 'rgba(255,40,20,.6)'); q.addColorStop(1, 'rgba(255,0,0,0)'); ctx.fillStyle = q; ctx.fillRect(x + w / 2 - 50, Y.floor - 736, 100, 100); ctx.restore(); }
    if (this.door < .1) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'center'; ctx.fillText('KAPIYA YASLANMAYINIZ', x + w / 2, y + h * .49); }
  },
  drawBellows() {
    const bx = this.bellowsX(); ctx.save(); ctx.translate(bx, Y.floor + 46); ctx.scale(1, .30); ctx.rotate(this.roll * 6); spr('turn', 0, 0, 3.3, 3.3); ctx.restore();
    ctx.save(); ctx.translate(bx, Y.floor - 370); ctx.transform(1, 0, this.roll * .5, 1, 0, 0); ctx.scale(1 + this.roll * .6, 1); spr('bellow', 0, 0, 2.1, 7.4); ctx.restore();
    [-1, 1].forEach(s => this.pole(bx + s * 112, 170, Y.npcFeet - 40));
  },
  pole(x, y0, y1) { spr('pole', x, (y0 + y1) / 2, .4, (y1 - y0) / 100); },
  rail() { for (let x = -40; x < VW; x += 329) spr('rail', x + 165, Y.rail, 3.3, .6); },
  /** Hanging strap with the yellow loop handle; returns the grip point. */
  strap(x, len, ang, broken) {
    ctx.save(); ctx.translate(x, Y.rail); ctx.rotate(-ang);
    if (broken) { ctx.drawImage(Img.get('band'), -15, -8, 30, 46); ctx.restore(); } else { const b = Img.get('band'); if (b) ctx.drawImage(b, -15, -8, 30, len + 16); spr('loop', 0, len + 26, .7, .9, 104); ctx.restore(); }
    const gx = len + 52; return [x + Math.sin(ang) * gx, Y.rail + Math.cos(ang) * gx];
  },
  poles() {
    const dr = this.doorRect(), xs = [dr[0] - 26, dr[0] + dr[2] + 26]; for (let x = dr[0] + dr[2] + 360; x < VW - 40; x += 520) if (Math.abs(x - this.bellowsX()) > 140) xs.push(x);
    xs.forEach(x => { softShadow(x, Y.npcFeet + 10, 34, 9, .5); this.pole(x, Y.rail, Y.npcFeet + 6); spr('flange', x, Y.npcFeet + 2, .6, .35); spr('pod', x, Y.npcFeet - 300, .7, 1); ctx.fillStyle = '#fff'; ctx.font = 'bold 10px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('STOP', x, Y.npcFeet - 300); });
  },
  seatBack(cx, glow) {
    if (glow) { ctx.save(); ctx.shadowColor = '#6dff9b'; ctx.shadowBlur = (34 + Math.sin(performance.now() / 90) * 12) * DPR; } else softShadow(cx, Y.cush, 88, 60, .28);
    spr(this.veh === 'metrobus' ? 'seatb_met' : 'seatb_bus', cx, Y.cush + 14 - 105, 1.5, 2.5, 99); if (glow) ctx.restore();
  },
  seatCushion(cx) { softShadow(cx, Y.seatB + 6, 70, 12, .55); spr(this.veh === 'metrobus' ? 'seatc_met' : 'seatc_bus', cx, Y.cush + 16 + 42, 1.6, 1.5); },
});

// ---------- people, assembled from rendered parts ----------
function segment(n, x1, y1, x2, y2, w, hex) {
  const im = typeof n === 'string' ? tinted(n, hex) : n; if (!im) return; const L = Math.max(8, Math.hypot(x2 - x1, y2 - y1));
  ctx.save(); ctx.translate((x1 + x2) / 2, (y1 + y2) / 2); ctx.rotate(Math.atan2(y2 - y1, x2 - x1)); ctx.drawImage(im, -L * 4.7 / 7, -w * 1.3 / 2, L * 9.4 / 7, w * 1.3); ctx.restore();
}
/** Two-bone limb; returns the direction of the last bone. */
function limb3(n, x1, y1, x2, y2, l1, l2, bend, w, hex, w2) {
  let dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || .01; const m = l1 + l2 - .5; if (d > m) { l1 *= d / m; l2 *= d / m; }
  const a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * bend, b = Math.atan2(dy, dx) + a, kx = x1 + Math.cos(b) * l1, ky = y1 + Math.sin(b) * l1;
  segment(n, x1, y1, kx, ky, w, hex); segment(n, kx, ky, x2, y2, w2 || w * .88, hex); return Math.atan2(y2 - ky, x2 - kx);
}
function hand3(kind, x, y, dir, hex, k, flip) { ctx.save(); ctx.translate(x, y); ctx.rotate(dir + Math.PI / 2); if (flip) ctx.scale(-1, 1); const f = kind === 'hand_fist'; spr(skinned(kind, hex), 0, f ? -.3 * k : -.6 * k, f ? 2.6 : 3, f ? 2.6 : 3.2, k); ctx.restore(); }
function shoe3(n, x, y, k, flip) { ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1); spr(n, .25 * k, -.42 * k, 2.9, 1.5, k); ctx.restore(); }
/** Head sprite; the neck goes behind the collar: call with part 0 before and 1 after the torso. */
function head3(n, x, y, k, part) { const im = Img.get(n); if (!im) return; const W = 4 * k, H = 4.2 * k, q = part === 2 ? .772 : part ? .815 : 1; ctx.drawImage(im, 0, 0, im.width, im.height * q, x - W / 2, y - H / 2 + .05 * k, W, H * q); }
const FACEI = { o: 1, angry: 2 }, TORSO = { man: 'tor_shirt', woman: 'tor_tee', student: 'tor_hoodie', uncle: 'tor_shirt', teyze: 'tor_coat', hero: 'tor_hoodie' };

/** Front-facing person; feet at (x,y), scale s, lean ang, o: hold (rail hand), face, walk phase, sit. */
function drawPerson(x, y, s, L, ang, o) {
  o = o || {}; const fat = L.fat || 1, walk = o.walk || 0, legH = o.sit ? 0 : 200, bw = 96 * fat, hero = L.kind === 'hero', skin = hero ? '#f2bf98' : HEADSKIN[L.head || 0], shoe = hero ? 'shoe_red' : 'shoe_black';
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); if (!o.sit) softShadow(0, 8, 96 * fat, 17, .55);
  if (!o.sit) {
    const st = Math.sin(walk) * 26, lift = Math.max(0, Math.cos(walk)) * 14, lift2 = Math.max(0, -Math.cos(walk)) * 14;
    shoe3(shoe, -36 + st, -lift + 12, 25, true); shoe3(shoe, 36 - st, -lift2 + 12, 25, false);
    limb3('limb_jean', -21 * fat, -legH - 4, -32 + st, -lift - 12, 100, 100, .5, 44 * Math.sqrt(fat), L.pants); limb3('limb_jean', 21 * fat, -legH - 4, 32 - st, -lift2 - 12, 100, 100, -.5, 44 * Math.sqrt(fat), L.pants);
  } else { [-1, 1].forEach(q => { shoe3(shoe, q * 30, 128, 24, q < 0); segment('limb_jean', q * 27, 26, q * 29, 108, 38, L.pants); }); }
  ctx.translate(0, -legH); ctx.rotate(ang);
  const sy = -168, hy = sy - 50, face = hero ? 'hero_' + (o.heroFace == null ? 3 : o.heroFace) : 'hd' + (L.head || 0) + '_' + (FACEI[o.face] || 0), hk = hero ? 44 : 41;
  head3(face, 0, hy, hk, 0);
  const tor = tinted(TORSO[L.kind] || 'tor_shirt', L.shirt); if (tor) ctx.drawImage(tor, -85 * bw / 96, sy - 32, 170 * bw / 96, 232);
  if (o.sit) { const lp = tinted('lap', L.pants); if (lp) ctx.drawImage(lp, -78 * fat, -46, 156 * fat, 114); }
  const shL = [-bw / 2 + 6, sy + 22], shR = [bw / 2 - 6, sy + 22], panic = o.face === 'o';
  if (o.hold) { const hh = Math.max(sy - 175, (Y.rail + 118 - y) / s + legH), a = limb3('limb_cloth', shR[0], shR[1], shR[0] + 22, hh + 10, 95, 95, 1, 32, L.shirt); hand3('hand_fist', shR[0] + 22, hh, a, skin, 20, true); }
  else { const sw = Math.sin(walk) * .5, hx = shR[0] + 14 + Math.sin(sw) * 50, h2 = shR[1] + 142, a = limb3('limb_cloth', shR[0], shR[1], hx, h2, 78, 78, -1, 32, L.shirt); hand3('hand_fist', hx, h2 + 6, a, skin, 19, true); }
  const lx = shL[0] - (panic ? 62 : 12) - Math.sin(walk) * 30, ly = shL[1] + (panic ? -46 : L.acc === 'phone' ? 88 : 142), a = limb3('limb_cloth', shL[0], shL[1], lx, ly, 78, 78, 1, 32, L.shirt);
  if (L.acc === 'bag') spr('bag', lx, ly + 62, 1.5, 1.7, 62);
  if (L.acc === 'phone' && !panic) spr('phone', lx + 6, ly - 22, .9, 1.4, 44);
  hand3(panic ? 'hand_open' : 'hand_fist', lx, ly + (panic ? -4 : 4), a, skin, 19);
  head3(face, 0, hy, hk, 1); ctx.restore();
}
/** The aunt's tartan shopping trolley. */
function drawCart(x, y, s, wheelRot) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); softShadow(0, 6, 80, 14, .55); spr('cart', 0, -190, 2.2, 3.7);
  [-40, 40].forEach(q => { ctx.save(); ctx.translate(q, -26); ctx.rotate(wheelRot); spr('wheel', 0, 0, 1.3, 1.3, 50); ctx.restore(); }); ctx.restore();
}

// ---------- lens: glossy floor reflection, warm or cold daylight ----------
const BUSLENS = {
  bloom: .42, sat: 1.10, vig: .42, thr: .70,
  glsl: `vec2 warp(vec2 u){return u;}
  vec3 light(vec2 u,vec3 c){float fl=P[0].x+(u.x-.5)*P[0].z;if(u.y<fl){float k=fl-u.y;vec2 m=vec2(u.x,fl+k*.92);float b=.0015+k*.018;vec3 r=(texture2D(T,m).rgb*.4+texture2D(T,m+vec2(b,b)).rgb*.15+texture2D(T,m+vec2(-b,b)).rgb*.15+texture2D(T,m+vec2(b,-b)).rgb*.15+texture2D(T,m-vec2(b,b)).rgb*.15);c+=r*P[0].y*exp(-k*7.)*(1.-smoothstep(.5,1.,dot(c,vec3(.4))));}
  c*=mix(vec3(1.),P[1].rgb,P[1].w);return c;}`,
  params(p) {
    const T = { morning: [1.05, 1.0, .93, .7], noon: [1, 1, 1, 0], sunset: [1.14, .95, .80, .8], night: [.90, .96, 1.10, .7] }[Scene.tod] || [1, 1, 1, 0];
    p[0] = 1 - (OY + Y.floor + 8 + Scene.shy) / VH; p[1] = (G.splat && G.splat.t > 0) ? 0 : .30; p[2] = -Math.tan(Scene.roll) * VW / VH; p[4] = T[0]; p[5] = T[1]; p[6] = T[2]; p[7] = T[3];
  },
};
