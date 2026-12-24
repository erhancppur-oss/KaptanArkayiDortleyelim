// ===================== the hero, assembled from rendered parts =====================
const HFACE = { calm: 0, panic: 1, bliss: 3, ko: 4, worried: 5 };
Object.assign(Player, {
  draw() {
    if (this.sit) return this.drawSitting();
    const fx = this.fx, fy = Y.feet - Math.max(0, -this.hop), th = this.th, hipH = 225 - (this.grip ? 16 : 0), SK = '#f2bf98';
    const hip = [fx + Math.sin(th) * hipH, fy - Math.cos(th) * hipH], tth = th * 1.12, sh = [hip[0] + Math.sin(tth) * 190, hip[1] - Math.cos(tth) * 190], hth = tth + this.head, px = Math.cos(tth), py = Math.sin(tth);
    const shL = [sh[0] - px * 56, sh[1] - py * 56 + 8], shR = [sh[0] + px * 56, sh[1] + py * 56 + 8];
    const ring = Scene.strap(this.homeX() + 70, 80, this.strapAng * .8, this.noStrap > 0);
    softShadow(this.fallen ? (fx + hip[0]) / 2 : fx, Y.feet + 12, this.fallen ? 330 : 135, 24, .65);
    const lf = [fx - 44, fy], rf = [fx + 44, fy]; if (this.fallen && Math.abs(th) > 1.2) { lf[1] -= 6; rf[1] -= 20; }
    ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(tth + this.pack * .4); spr('pack', 0, -82, 2.3, 2.9, 102); ctx.restore();
    shoe3('shoe_red', lf[0] - 4, lf[1] + 16, 33, true); shoe3('shoe_red', rf[0] + 4, rf[1] + 16, 33, false);
    limb3('limb_jean', hip[0] - 25 * Math.cos(th), hip[1] - 25 * Math.sin(th) - 4, lf[0], lf[1] - 14, 112, 112, .7, 54, HERO.pants); limb3('limb_jean', hip[0] + 25 * Math.cos(th), hip[1] + 25 * Math.sin(th) - 4, rf[0], rf[1] - 14, 112, 112, -.7, 54, HERO.pants);
    const nk = [sh[0] + Math.sin(tth) * 20, sh[1] - Math.cos(tth) * 20], hc = [nk[0] + Math.sin(hth) * 62, nk[1] - Math.cos(hth) * 62], face = 'hero_' + HFACE[this.expression()], hk = 58;
    const head = part => { ctx.save(); ctx.translate(hc[0], hc[1]); ctx.rotate(hth); head3(face, 0, 0, hk, part); ctx.restore(); };
    head(0);
    ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(tth); const t = tinted('tor_hoodie', HERO.hoodie); if (t) ctx.drawImage(t, -108, -232, 216, 262);
    [-1, 1].forEach(s => segment('limb_cloth', s * 42, -186, s * 50, -44, 17, '#c26a08')); ctx.restore();
    const fa = this.arm + .25, fh = [shL[0] - Math.sin(fa) * 244 - 10, shL[1] + Math.cos(fa) * 244]; let a = limb3('limb_cloth', shL[0], shL[1], fh[0], fh[1], 128, 128, 1, 42, HERO.hoodie); hand3('hand_open', fh[0], fh[1], a, SK, 29);
    head(1);
    let hand; const hold = this.holding(); if (hold) hand = [ring[0] + 2, ring[1] + 2]; else { const q = performance.now() / 90; hand = [shR[0] + 60 + Math.sin(q) * 40, shR[1] - 220 + Math.cos(q * 1.3) * 30]; }
    const d = Math.hypot(hand[0] - shR[0], hand[1] - shR[1]), ux = (hand[0] - shR[0]) / d, uy = (hand[1] - shR[1]) / d, st = d > 300; a = limb3('limb_cloth', shR[0], shR[1], hand[0] - ux * 26, hand[1] - uy * 26, st ? d / 2 : 142, st ? d / 2 : 142, 1, st ? 34 : 42, HERO.hoodie); hand3(hold ? 'hand_fist' : 'hand_open', hand[0] - ux * 8, hand[1] - uy * 8, a, SK, this.grip ? 34 : 30, true);
    if (this.grip && hold) for (let k = 0; k < 4; k++) { const b = -2.7 + k * .6; ctx.globalAlpha = .7; line(hand[0] + Math.cos(b) * 40, hand[1] + Math.sin(b) * 40, hand[0] + Math.cos(b) * 54, hand[1] + Math.sin(b) * 54, 3, '#fff'); ctx.globalAlpha = 1; }
    this.headPos = hc;
  },
  drawSitting() {
    const L = { kind: 'hero', shirt: HERO.hoodie, pants: HERO.pants, fat: 1.08 }; drawPerson(this.sitX, Y.cush + 20, 1.08, L, Math.sin(performance.now() / 500) * .03, { sit: true, heroFace: 3 }); this.headPos = [this.sitX, Y.cush - 220];
  },
});
