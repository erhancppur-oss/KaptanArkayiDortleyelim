// ===================== realistic İETT bus / metrobüs interior =====================
// Modelled on the real fleets: light-grey panels, stainless ceiling rails with yellow loop
// handles, yellow poles with red STOP pods, grey shell seats (blue patterned in buses,
// red-and-white in the metrobüs), dark speckled rubber floor, bonded black-framed glass,
// LED ceiling strip, sliding doors and (metrobüs) the articulation bellows.
const VEH = {
  bus: { fabric: '#1d4fa0', fabric2: '#3fb7a4', fabricDots: '#d6f0ff', shell: '#8d949c', name: 'İETT' },
  metrobus: { fabric: '#c8202b', fabric2: '#ffffff', fabricDots: '#ffd0d0', shell: '#9aa1a8', name: 'METROBÜS' }
};

Object.assign(Scene, {
  veh: 'bus', door: 0, doorT: 0, pats: {},
  // seat fabric like the real upholstery
  fabric(kind) {
    if (this.pats[kind]) return this.pats[kind];
    const v = VEH[kind];
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = v.fabric; g.fillRect(0, 0, 64, 64);
    // woven texture
    for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(0,0,0,' + (hash(i) * 0.12) + ')'; g.fillRect(hash(i * 1.7) * 64, hash(i * 2.3) * 64, 2, 2); }
    if (kind === 'bus') { // İETT: little turquoise figures/arrows + white dots
      g.fillStyle = v.fabric2;
      for (let k = 0; k < 4; k++) {
        const x = (k % 2) * 32 + 8, y = (k >> 1) * 32 + 6 + (k % 2) * 8;
        g.beginPath(); g.arc(x + 6, y + 3, 3, 0, TAU); g.fill();
        g.fillRect(x + 4, y + 7, 5, 10); g.fillRect(x, y + 9, 13, 3);
        g.fillRect(x + 3, y + 17, 3, 7); g.fillRect(x + 7, y + 17, 3, 7);
      }
      g.fillStyle = v.fabricDots;
      for (let k = 0; k < 6; k++) g.fillRect(hash(k + 40) * 60, hash(k + 70) * 60, 2, 2);
    } else { // metrobüs: white squares and squiggles on red
      g.fillStyle = v.fabric2;
      for (let k = 0; k < 4; k++) { const x = (k % 2) * 32 + 6, y = (k >> 1) * 32 + 6 + (k % 2) * 10; g.fillRect(x, y, 7, 7); }
      g.strokeStyle = v.fabricDots; g.lineWidth = 2;
      for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(10 + k * 18, 50); g.lineTo(16 + k * 18, 42); g.lineTo(22 + k * 18, 50); g.stroke(); }
    }
    return (this.pats[kind] = ctx.createPattern(c, 'repeat'));
  },
  // cylinder shading for poles and rails
  tube(x1, y1, x2, y2, w, base, hi) {
    const vertical = Math.abs(x2 - x1) < Math.abs(y2 - y1);
    const g = vertical ? ctx.createLinearGradient(x1 - w / 2, 0, x1 + w / 2, 0) : ctx.createLinearGradient(0, y1 - w / 2, 0, y1 + w / 2);
    g.addColorStop(0, shade(base, -0.35)); g.addColorStop(0.35, hi); g.addColorStop(0.55, base); g.addColorStop(1, shade(base, -0.45));
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.lineCap = 'butt'; ctx.lineWidth = w + 3; ctx.strokeStyle = 'rgba(30,30,40,0.55)'; ctx.stroke();
    ctx.lineWidth = w; ctx.strokeStyle = g; ctx.stroke();
  },
  doorRect() { const w = 250; return [Math.max(20, VW * 0.08), Y.winT - 26, w, Y.floor - Y.winT + 26]; },
  windows() {
    const out = [];
    const pw = 300, gap = 30;
    const d = this.doorRect();
    let x = d[0] + d[2] + 34;
    // windows to the right of the door, then fill to the left edge
    while (x < VW + pw) { out.push([x, Y.winT, pw, Y.winB - Y.winT]); x += pw + gap; }
    x = d[0] - 34 - pw;
    while (x > -pw) { out.push([x, Y.winT, pw, Y.winB - Y.winT]); x -= pw + gap; }
    return out;
  },
  bellowsX() { return this.veh === 'metrobus' ? VW * 0.86 : -9999; },

  drawBack() {
    const top = -OY - 20;
    const lit = this.palette().lights > 0.5;
    // ---- ceiling: curved light-grey panels, LED strip, air ducts ----
    let g = ctx.createLinearGradient(0, top, 0, Y.ceil);
    g.addColorStop(0, '#b9bec4'); g.addColorStop(0.55, '#dfe2e5'); g.addColorStop(1, '#cfd3d7');
    ctx.fillStyle = g; ctx.fillRect(0, top, VW, Y.ceil - top + 4);
    for (let x = -((this.dist * 0) % 180); x < VW; x += 180) { ctx.fillStyle = 'rgba(0,0,0,0.07)'; ctx.fillRect(x, top, 2, Y.ceil - top); }
    // LED light strip
    g = ctx.createLinearGradient(0, Y.ceil - 150, 0, Y.ceil - 118);
    g.addColorStop(0, '#f4f7fb'); g.addColorStop(0.5, lit ? '#ffffff' : '#fbfdff'); g.addColorStop(1, '#c9ced4');
    ctx.fillStyle = g; ctx.fillRect(0, Y.ceil - 150, VW, 30);
    if (lit) { ctx.fillStyle = 'rgba(255,255,240,0.18)'; ctx.fillRect(0, Y.ceil - 122, VW, 110); }
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(0, Y.ceil - 121, VW, 3);
    // side air duct with vents
    g = ctx.createLinearGradient(0, Y.ceil - 70, 0, Y.ceil);
    g.addColorStop(0, '#c3c8cd'); g.addColorStop(1, '#a9afb5');
    ctx.fillStyle = g; ctx.fillRect(0, Y.ceil - 70, VW, 70);
    for (let x = 30; x < VW; x += 150) {
      rr(x, Y.ceil - 52, 90, 30, 6); ctx.fillStyle = '#8e959c'; ctx.fill();
      for (let k = 0; k < 7; k++) { ctx.fillStyle = '#5e646b'; ctx.fillRect(x + 8 + k * 11, Y.ceil - 46, 5, 18); }
      circle(x + 120, Y.ceil - 37, 9); ctx.fillStyle = '#6d737a'; ctx.fill(); // reading-light / speaker
    }
    // hanging LCD passenger screen (metrobüs) or LED next-stop strip (bus)
    const sx = VW * 0.62;
    line(sx - 70, Y.ceil - 118, sx - 70, Y.ceil - 92, 5, '#6d737a'); line(sx + 70, Y.ceil - 118, sx + 70, Y.ceil - 92, 5, '#6d737a');
    rr(sx - 110, Y.ceil - 96, 220, 56, 8); fillStroke('#1b1d22', 4, '#55595f');
    ctx.save(); rr(sx - 102, Y.ceil - 89, 204, 42, 4); ctx.clip();
    ctx.fillStyle = this.veh === 'metrobus' ? '#0b3d7a' : '#0a0a0a'; ctx.fillRect(sx - 102, Y.ceil - 89, 204, 42);
    ctx.font = 'bold 20px Courier New, monospace'; ctx.textBaseline = 'middle';
    ctx.fillStyle = this.veh === 'metrobus' ? '#fff' : '#ff9d1a';
    const msg = (typeof G !== 'undefined' && G.state !== 'menu' ? 'SONRAKİ DURAK: ' + G.stopName(G.stop).toLocaleUpperCase('tr') : 'İYİ YOLCULUKLAR') + '     ';
    const w = ctx.measureText(msg).width;
    const off = (performance.now() / 18) % w;
    ctx.fillText(msg + msg, sx - 100 - off, Y.ceil - 67);
    ctx.restore();
    // ---- wall strip above windows ----
    g = ctx.createLinearGradient(0, Y.ceil, 0, Y.winT);
    g.addColorStop(0, '#d5d9dd'); g.addColorStop(1, '#e9ecef');
    ctx.fillStyle = g; ctx.fillRect(0, Y.ceil, VW, Y.winT - Y.ceil);
    // ---- city through windows + open door ----
    const wins = this.windows();
    const dr = this.doorRect();
    ctx.save();
    ctx.beginPath();
    wins.forEach(w => rr(w[0], w[1], w[2], w[3], 14, true));
    rr(dr[0], dr[1], dr[2], dr[3], 6, true);
    ctx.clip();
    this.drawCity();
    // pavement visible through the door
    ctx.fillStyle = this.palette().ground; ctx.fillRect(dr[0], Y.winB, dr[2], Y.floor - Y.winB);
    ctx.fillStyle = '#c9c4b5'; ctx.fillRect(dr[0], Y.floor - 60, dr[2], 14);
    // tinted glass
    ctx.fillStyle = 'rgba(60,110,120,0.13)'; ctx.fillRect(0, Y.winT, VW, Y.winB - Y.winT);
    ctx.restore();
    // wall panels between windows
    ctx.fillStyle = '#dcdfe2';
    ctx.fillRect(0, Y.winT, VW, 0); // (panel colour set for pillars below)
    wins.slice().sort((a, b) => a[0] - b[0]).forEach((w, i, arr) => {
      const nx = i + 1 < arr.length ? arr[i + 1][0] : VW + 400;
      const px = w[0] + w[2], pw = nx - px;
      if (pw > 0 && pw < 200) {
        g = ctx.createLinearGradient(px, 0, px + pw, 0);
        g.addColorStop(0, '#c7cbcf'); g.addColorStop(0.5, '#e3e6e9'); g.addColorStop(1, '#c7cbcf');
        ctx.fillStyle = g; ctx.fillRect(px, Y.winT - 2, pw, Y.winB - Y.winT + 4);
      }
    });
    // black bonded-glass borders with frit dots, reflections, tilt-window seam
    wins.forEach((w, i) => {
      ctx.save(); rr(w[0], w[1], w[2], w[3], 14); ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.beginPath(); ctx.moveTo(w[0] + 40, w[1]); ctx.lineTo(w[0] + 140, w[1]); ctx.lineTo(w[0] + 60, w[1] + w[3]); ctx.lineTo(w[0] - 40, w[1] + w[3]); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(w[0] + 170, w[1], 24, w[3]);
      ctx.restore();
      rr(w[0], w[1], w[2], w[3], 14); ctx.lineWidth = 14; ctx.strokeStyle = '#17181c'; ctx.stroke();
      ctx.fillStyle = 'rgba(23,24,28,0.55)';
      for (let x = w[0] + 12; x < w[0] + w[2] - 8; x += 9) { circle(x, w[1] + 12, 2.2); ctx.fill(); circle(x, w[1] + w[3] - 12, 2.2); ctx.fill(); }
      if (i % 2 === 0) { // top tilting section
        line(w[0] + 6, w[1] + 78, w[0] + w[2] - 6, w[1] + 78, 7, '#17181c');
        rr(w[0] + w[2] / 2 - 22, w[1] + 72, 44, 10, 4); ctx.fillStyle = '#55595f'; ctx.fill();
      }
      if (i % 3 === 1) { // emergency hammer + sticker
        rr(w[0] + w[2] - 46, w[1] + 96, 30, 54, 5); fillStroke('#e2312b', 2, '#7a1010');
        line(w[0] + w[2] - 31, w[1] + 104, w[0] + w[2] - 31, w[1] + 140, 5, '#222');
        ctx.fillStyle = '#e2312b'; ctx.fillRect(w[0] + w[2] - 40, w[1] + 100, 18, 9);
      }
    });
    // ---- lower wall (grey kick panels) ----
    g = ctx.createLinearGradient(0, Y.winB, 0, Y.floor);
    g.addColorStop(0, '#c4c8cc'); g.addColorStop(0.15, '#d6d9dc'); g.addColorStop(1, '#9fa5ab');
    ctx.fillStyle = g; ctx.fillRect(0, Y.winB + 6, VW, Y.floor - Y.winB);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(0, Y.winB + 6, VW, 4);
    for (let x = 0; x < VW; x += 240) ctx.fillRect(x, Y.winB + 10, 2, Y.floor - Y.winB);
    // heater grille along the wall
    ctx.fillStyle = '#7f868d'; ctx.fillRect(0, Y.floor - 52, VW, 26);
    ctx.fillStyle = '#5c6268'; for (let x = 0; x < VW; x += 10) ctx.fillRect(x, Y.floor - 48, 5, 18);
    // ---- door ----
    this.drawDoor(dr);
    // ---- floor: dark speckled rubber ----
    const fb = VH - OY + 20;
    g = ctx.createLinearGradient(0, Y.floor, 0, fb);
    g.addColorStop(0, '#4a4f56'); g.addColorStop(0.4, '#3c4047'); g.addColorStop(1, '#2c2f35');
    ctx.fillStyle = g; ctx.fillRect(0, Y.floor, VW, fb - Y.floor);
    for (let i = 0; i < 260; i++) { ctx.fillStyle = i % 3 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.25)'; ctx.fillRect(hash(i * 1.3) * VW, Y.floor + hash(i * 2.9) * (fb - Y.floor), 3, 3); }
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, Y.floor, VW, 6);
    // yellow anti-slip edge at the door and "metrobüs" floor turntable / bellows
    ctx.fillStyle = '#f2c230'; ctx.fillRect(dr[0], Y.floor + 2, dr[2], 12);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; for (let x = dr[0]; x < dr[0] + dr[2]; x += 16) ctx.fillRect(x, Y.floor + 2, 7, 12);
    if (this.veh === 'metrobus') this.drawBellows();
    // ---- small stickers ----
    const wsorted = wins.slice().sort((a, b) => a[0] - b[0]);
    const w0 = wsorted.find(w => w[0] > dr[0]) || wsorted[0];
    ctx.save();
    rr(w0[0] + 20, Y.ceil + 8, 250, 22, 4); fillStroke('#ffffff', 2, '#9aa1a8');
    ctx.font = 'bold 14px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#c8202b'; ctx.fillText('ŞOFÖRLE KONUŞMAK YASAKTIR', w0[0] + 145, Y.ceil + 19);
    if (wsorted[2]) {
      const w2 = wsorted[2];
      rr(w2[0] + 30, Y.ceil + 8, 230, 22, 4); fillStroke('#1d4fa0', 2, '#ffffff');
      ctx.fillStyle = '#fff'; ctx.fillText('YAŞLI • ENGELLİ • HAMİLE', w2[0] + 145, Y.ceil + 19);
    }
    ctx.restore();
  },

  drawDoor(dr) {
    const [x, y, w, h] = dr;
    // frame
    rr(x - 14, y - 10, w + 28, h + 14, 8); ctx.lineWidth = 12; ctx.strokeStyle = '#6d737a'; ctx.stroke();
    // door-open warning lamp
    circle(x + w / 2, y - 16, 9); ctx.fillStyle = this.door > 0.05 ? (Math.floor(performance.now() / 250) % 2 ? '#ff3b30' : '#7a1010') : '#5b1a1a'; ctx.fill();
    const open = this.door * (w / 2 - 20);
    [[x - open, 1], [x + w / 2 + open, -1]].forEach(([lx, side]) => {
      const lw = w / 2;
      ctx.save();
      ctx.beginPath(); ctx.rect(x - 30, y - 30, w + 60, h + 40); ctx.clip();
      rr(lx + 3, y, lw - 6, h - 4, 6); fillStroke('rgba(150,190,200,0.25)', 10, '#2b2e33');
      // glass reflection + grab bar + yellow edge stripes
      ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.moveTo(lx + 20, y + 10); ctx.lineTo(lx + 60, y + 10); ctx.lineTo(lx + 20, y + 200); ctx.fill();
      line(lx + 6, y + h * 0.45, lx + lw - 6, y + h * 0.45, 12, '#2b2e33');
      const ex = side > 0 ? lx + lw - 10 : lx + 10;
      this.tube(ex, y + 60, ex, y + h - 80, 12, '#f2c230', '#fff6c0');
      ctx.fillStyle = '#2b2e33'; ctx.fillRect(lx + 3, y + h - 70, lw - 6, 66);
      ctx.restore();
    });
    // "KAPI" pictogram
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Arial'; ctx.textAlign = 'center';
    if (this.door < 0.1) ctx.fillText('KAPIYA YASLANMAYINIZ', x + w / 2, y + h * 0.45 - 16);
  },

  drawBellows() {
    const bx = this.bellowsX();
    const w = 170, t = this.roll * 300;
    // ribbed rubber bellows from ceiling to floor
    ctx.save();
    ctx.translate(bx, 0);
    const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    g.addColorStop(0, '#5a6067'); g.addColorStop(0.5, '#8a9097'); g.addColorStop(1, '#5a6067');
    ctx.fillStyle = g;
    ctx.fillRect(-w / 2, Y.ceil - 90, w, Y.floor - Y.ceil + 90);
    for (let k = 0; k < 9; k++) {
      const xx = -w / 2 + 10 + k * (w - 20) / 8 + t * (k / 8 - 0.5) * 0.3;
      ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(xx, Y.ceil - 90, 6, Y.floor - Y.ceil + 90);
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(xx + 6, Y.ceil - 90, 4, Y.floor - Y.ceil + 90);
    }
    // turntable floor plate that swivels in turns
    ctx.save(); ctx.translate(0, Y.floor + 40); ctx.scale(1, 0.25); ctx.rotate(this.roll * 6);
    circle(0, 0, 150); fillStroke('#8f969d', 6, '#4a4f56');
    for (let k = 0; k < 12; k++) { ctx.save(); ctx.rotate(k / 12 * TAU); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(30, -4, 110, 8); ctx.restore(); }
    ctx.restore();
    // yellow guard rails on both sides
    this.tube(-w / 2 - 10, Y.ceil - 60, -w / 2 - 10, Y.npcFeet - 40, 13, '#f2c230', '#fff6c0');
    this.tube(w / 2 + 10, Y.ceil - 60, w / 2 + 10, Y.npcFeet - 40, 13, '#f2c230', '#fff6c0');
    ctx.restore();
  },

  rail() {
    const y = Y.rail;
    // stainless rail with ceiling brackets
    for (let x = 80; x < VW; x += 300) { this.tube(x, Y.ceil - 10, x, y, 9, '#9aa1a8', '#eef2f5'); }
    this.tube(0, y, VW, y, 15, '#a7aeb5', '#f4f7fa');
  },
  // hanging strap with the yellow loop handle used in İETT buses; returns the grip point
  strap(x, len, ang, broken) {
    const y0 = Y.rail;
    const ex = x + Math.sin(ang) * len, ey = y0 + Math.cos(ang) * len;
    // clamp on the rail
    rr(x - 9, y0 - 12, 18, 22, 5); ctx.fillStyle = '#4a4f56'; ctx.fill();
    if (broken) {
      line(x, y0, x + Math.sin(ang) * 26, y0 + Math.cos(ang) * 26, 10, '#3a3f46');
      line(x + Math.sin(ang) * 22, y0 + Math.cos(ang) * 22, x + Math.sin(ang) * 32 + 6, y0 + Math.cos(ang) * 32, 6, '#3a3f46');
      return [ex, ey];
    }
    line(x, y0, ex, ey, 12, '#2a2d33');
    line(x - 2, y0, ex - 2, ey, 4, '#4f555d');
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(-ang);
    // yellow loop: rounded ring with a thick grip at the bottom
    rr(-17, 0, 34, 50, 15); ctx.lineWidth = 12; ctx.strokeStyle = '#7a5d05'; ctx.stroke();
    rr(-17, 0, 34, 50, 15); ctx.lineWidth = 8; ctx.strokeStyle = '#f5c518'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-11, 4); ctx.quadraticCurveTo(-15, 25, -9, 44); ctx.lineWidth = 2.5; ctx.strokeStyle = '#fff2a8'; ctx.stroke();
    ctx.restore();
    return [ex + Math.sin(ang) * 46, ey + Math.cos(ang) * 46];
  },
  straps(skipX) {
    for (let x = 46; x < VW; x += 96) {
      if (Math.abs(x - skipX) < 50 || Math.abs(x - this.bellowsX()) < 110) continue;
      this.strap(x, (x / 96 | 0) % 2 ? 58 : 82, this.sway * 0.9 + Math.sin(this.dist * 0.004 + x) * 0.04);
    }
  },
  poles() {
    const dr = this.doorRect();
    const xs = [dr[0] - 20, dr[0] + dr[2] + 20];
    for (let x = dr[0] + dr[2] + 360; x < VW - 40; x += 520) if (Math.abs(x - this.bellowsX()) > 140) xs.push(x);
    xs.forEach((x, i) => {
      this.tube(x, Y.rail, x, Y.npcFeet + 6, 15, '#f2c230', '#fff6c0');
      // floor flange
      ellipse(x, Y.npcFeet + 8, 22, 7); ctx.fillStyle = '#6d737a'; ctx.fill();
      // red STOP pod
      const py = Y.npcFeet - 300;
      rr(x - 19, py - 26, 38, 52, 14); fillStroke('#8d949c', 2, '#4a4f56');
      circle(x, py, 15); fillStroke('#e2231a', 3, '#7a1010');
      ctx.fillStyle = '#fff'; ctx.font = 'bold 9px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('STOP', x, py + 1);
    });
  },
  seatSlots() {
    const out = [], w = 128, gap = 14;
    const dr = this.doorRect(), bx = this.bellowsX();
    for (let x = 30 + w / 2; x < VW - w / 2; x += w + gap) {
      if (x + w / 2 > dr[0] - 30 && x - w / 2 < dr[0] + dr[2] + 30) continue;
      if (Math.abs(x - bx) < 170) continue;
      out.push(x);
    }
    return out;
  },
  // grey plastic shell with a fabric insert, like the real seats
  seatBack(cx, glow) {
    const w = 124, top = Y.seatT, h = Y.cush - Y.seatT + 14;
    if (glow) { ctx.save(); ctx.shadowColor = '#6dff9b'; ctx.shadowBlur = 34 + Math.sin(performance.now() / 90) * 12; }
    const v = VEH[this.veh];
    let g = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
    g.addColorStop(0, shade('#9aa1a8', -0.25)); g.addColorStop(0.3, '#c2c7cc'); g.addColorStop(1, shade('#9aa1a8', -0.3));
    ctx.beginPath();
    ctx.moveTo(cx - w / 2 + 6, top + h); ctx.lineTo(cx - w / 2, top + 40);
    ctx.quadraticCurveTo(cx - w / 2, top, cx - w / 2 + 34, top - 4); ctx.lineTo(cx + w / 2 - 34, top - 4);
    ctx.quadraticCurveTo(cx + w / 2, top, cx + w / 2, top + 40); ctx.lineTo(cx + w / 2 - 6, top + h); ctx.closePath();
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#4a4f56'; ctx.stroke();
    if (glow) ctx.restore();
    rr(cx - w / 2 + 12, top + 16, w - 24, h - 30, 16); ctx.fillStyle = this.fabric(this.veh); ctx.fill();
    g = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.3)'); g.addColorStop(0.35, 'rgba(255,255,255,0.08)'); g.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.stroke();
    // grab handle on the shell top
    this.tube(cx - 34, top - 10, cx + 34, top - 10, 9, this.veh === 'metrobus' ? '#f2c230' : '#8d949c', '#f4f7fa');
  },
  seatCushion(cx) {
    const w = 124;
    // cantilever seat mount from the wall
    ctx.fillStyle = '#5c6268'; ctx.fillRect(cx - 50, Y.cush + 44, 100, 14);
    ctx.fillStyle = '#4a4f56'; ctx.fillRect(cx - 6, Y.cush + 50, 12, Y.seatB - Y.cush - 60);
    rr(cx - w / 2 - 2, Y.cush, w + 4, 50, 14);
    ctx.fillStyle = '#8d949c'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#4a4f56'; ctx.stroke();
    rr(cx - w / 2 + 6, Y.cush + 3, w - 12, 30, 12); ctx.fillStyle = this.fabric(this.veh); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(cx - w / 2 + 10, Y.cush + 5, w - 20, 8);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ellipse(cx, Y.seatB + 4, 60, 8); ctx.fill();
  }
});
