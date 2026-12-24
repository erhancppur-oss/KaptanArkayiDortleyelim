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

  straps(skipX) {
    for (let x = 46; x < VW; x += 96) {
      if (Math.abs(x - skipX) < 50 || Math.abs(x - this.bellowsX()) < 110) continue;
      this.strap(x, (x / 96 | 0) % 2 ? 58 : 82, this.sway * 0.9 + Math.sin(this.dist * 0.004 + x) * 0.04);
    }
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

});
