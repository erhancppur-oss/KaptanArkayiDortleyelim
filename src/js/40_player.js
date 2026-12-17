// ===================== the standing hero: ragdoll-ish balance body =====================
const HERO = { skin: '#f2c29b', hoodie: '#3fae6a', pants: '#3c5a99', shoe: '#e2403a', pack: '#ffb020', hair: '#3a2416' };

const Player = {
  th: 0, om: 0,          // lean angle (rad, + = right) and angular speed
  u: 0,                  // lean input -1..1 (smoothed)
  grip: false, stam: 1, tired: false,
  slip: 0,               // hand slipped off the strap (s left)
  noStrap: 0,            // strap broke (s left)
  head: 0, headV: 0, arm: 0, armV: 0, pack: 0, packV: 0,
  hop: 0, hopV: 0,       // vertical bounce on bumps
  fx: 0,                 // feet x (slides when fallen)
  fallen: false, fallT: 0,
  sit: false, sitX: 0,
  strapAng: 0, strapV: 0,
  sweatT: 0,
  reset() {
    Object.assign(this, { th: 0, om: 0, u: 0, grip: false, stam: 1, tired: false, slip: 0, noStrap: 0, head: 0, headV: 0, arm: 0, armV: 0, pack: 0, packV: 0, hop: 0, hopV: 0, fallen: false, fallT: 0, sit: false, strapAng: 0, strapV: 0 });
    this.fx = this.homeX();
  },
  homeX() { return VW / 2 - 30; },
  holding() { return this.slip <= 0 && this.noStrap <= 0 && !this.fallen; },

  // secondary motion (head lag, flailing arm, backpack bounce, strap swing)
  anim(dt, F) {
    const k = 140, c = 11;
    this.headV += (-this.head * k - this.headV * c - this.om * 9 * dt * 60 * 0.05) * dt; this.head += this.headV * dt;
    this.head = clamp(this.head, -0.6, 0.6);
    const panic = clamp(Math.abs(this.th) * 1.6, 0, 1);
    const armT = -this.th * 1.7 - this.om * 0.35 + (panic > 0.5 ? Math.sin(performance.now() / 70) * 0.9 * panic : 0) - (this.holding() ? 0 : 1.6 * sgn(this.th));
    this.armV += ((armT - this.arm) * 60 - this.armV * 9) * dt; this.arm += this.armV * dt;
    this.packV += (-this.pack * 90 - this.packV * 6 - this.om * 3 + this.hopV * 0.003) * dt; this.pack += this.packV * dt;
    this.hopV += (-this.hop * 260 - this.hopV * 9) * dt; this.hop += this.hopV * dt;
    this.strapV += (-this.strapAng * 30 - this.strapV * 3 + F * 0.05 + (this.holding() ? (this.th - this.strapAng) * 25 : 0)) * dt;
    this.strapAng = clamp(this.strapAng + this.strapV * dt, -0.9, 0.9);
    if (this.fallen) {
      this.fallT += dt;
      const target = sgn(this.th) * Math.PI / 2;
      this.om += (target - this.th) * 40 * dt - this.om * 4 * dt;
      this.th += this.om * dt;
      if (Math.abs(this.th) > Math.PI / 2) { this.th = target; this.om = -this.om * 0.35; }
      // slide the feet so the body lies on screen
      const want = this.homeX() - sgn(this.th) * 230;
      this.fx = lerp(this.fx, want, 1 - Math.exp(-dt * 5));
    }
  },

  expression() {
    if (this.fallen) return 'ko';
    if (this.sit) return 'bliss';
    const a = Math.abs(this.th) + Math.abs(this.om) * 0.15;
    if (a > 0.62 || !this.holding()) return 'panic';
    if (a > 0.32 || this.grip) return 'worried';
    return 'calm';
  },

  draw() {
    if (this.sit) return this.drawSitting();
    const fx = this.fx, fy = Y.feet - Math.max(0, -this.hop);
    const th = this.th;
    const crouch = this.grip ? 16 : 0;
    const hipH = 225 - crouch;
    const hip = [fx + Math.sin(th) * hipH, fy - Math.cos(th) * hipH];
    const tth = th * 1.12;
    const sh = [hip[0] + Math.sin(tth) * 190, hip[1] - Math.cos(tth) * 190];
    const hth = tth + this.head;
    const perp = [Math.cos(tth), Math.sin(tth)];
    const shL = [sh[0] - perp[0] * 58, sh[1] - perp[1] * 58];
    const shR = [sh[0] + perp[0] * 58, sh[1] + perp[1] * 58];
    const strapX = this.homeX() + 70;
    // the hero's own strap
    const ring = Scene.strap(strapX, 80, this.strapAng * 0.8, this.noStrap > 0);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ellipse(this.fallen ? (fx + hip[0]) / 2 : fx, Y.feet + 8, this.fallen ? 300 : 110, 18); ctx.fill();
    // legs & feet (feet planted, a bit apart)
    const lf = [fx - 44, fy], rf = [fx + 44, fy];
    if (this.fallen && Math.abs(th) > 1.2) { lf[1] -= 6; rf[1] -= 20; }
    // backpack (behind)
    ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(tth + this.pack * 0.4);
    rr(-88, -200, 176, 175, 34); fillStroke(HERO.pack, 6);
    rr(-60, -230, 120, 46, 20); fillStroke(shade(HERO.pack, -0.15), 5);
    ctx.restore();
    const kneeBend = this.fallen ? 1 : 1;
    limb(hip[0] - 24 * Math.cos(th), hip[1] - 24 * Math.sin(th), lf[0], lf[1], 120, 120, -kneeBend, 34, HERO.pants);
    limb(hip[0] + 24 * Math.cos(th), hip[1] + 24 * Math.sin(th), rf[0], rf[1], 120, 120, kneeBend, 34, HERO.pants);
    ellipse(lf[0] - 10, lf[1], 34, 16); fillStroke(HERO.shoe, 5);
    ellipse(rf[0] + 10, rf[1], 34, 16); fillStroke(HERO.shoe, 5);
    ctx.fillStyle = '#fff'; ctx.fillRect(lf[0] - 38, lf[1] + 4, 52, 6); ctx.fillRect(rf[0] - 16, rf[1] + 4, 52, 6);
    // torso (hoodie)
    ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(tth);
    ctx.beginPath();
    ctx.moveTo(-56, 10); ctx.lineTo(-68, -160); ctx.quadraticCurveTo(-66, -196, -34, -198); ctx.lineTo(34, -198);
    ctx.quadraticCurveTo(66, -196, 68, -160); ctx.lineTo(56, 10); ctx.closePath();
    fillStroke(HERO.hoodie, 6);
    rr(-40, -70, 80, 40, 14); fillStroke(shade(HERO.hoodie, -0.15), 4); // pocket
    line(-46, -196, -40, -20, 12, INK); line(-46, -196, -40, -20, 7, shade(HERO.pack, -0.25)); // backpack straps
    line(46, -196, 40, -20, 12, INK); line(46, -196, 40, -20, 7, shade(HERO.pack, -0.25));
    line(-12, -190, -16, -140, 4, '#fff'); line(12, -190, 16, -140, 4, '#fff'); // hoodie strings
    ctx.restore();
    // free (left) arm flails
    const fa = this.arm + 0.25;
    const fh = [shL[0] - Math.sin(fa) * 250 - 10, shL[1] + Math.cos(fa) * 250];
    limb(shL[0], shL[1], fh[0], fh[1], 135, 135, 1, 30, HERO.hoodie);
    circle(fh[0], fh[1], 20); fillStroke(HERO.skin, 5);
    // head
    const nk = [sh[0] + Math.sin(tth) * 20, sh[1] - Math.cos(tth) * 20];
    const hc = [nk[0] + Math.sin(hth) * 62, nk[1] - Math.cos(hth) * 62];
    ctx.save(); ctx.translate(hc[0], hc[1]); ctx.rotate(hth);
    this.drawHead(this.expression());
    ctx.restore();
    // holding (right) arm: to the strap ring, else flailing up
    let hand;
    if (this.holding()) hand = [ring[0] + 4, ring[1] + 6];
    else {
      const t = performance.now() / 90;
      hand = [shR[0] + 60 + Math.sin(t) * 40, shR[1] - 220 + Math.cos(t * 1.3) * 30];
    }
    const d = Math.hypot(hand[0] - shR[0], hand[1] - shR[1]);
    const stretch = d > 300;
    limb(shR[0], shR[1], hand[0], hand[1], stretch ? d / 2 : 150, stretch ? d / 2 : 150, 1, stretch ? 22 : 30, HERO.hoodie);
    circle(hand[0], hand[1], this.grip ? 24 : 21); fillStroke(HERO.skin, 5);
    if (this.grip && this.holding()) { // tension marks
      for (let k = 0; k < 3; k++) { const a = -2.4 + k * 0.6; line(hand[0] + Math.cos(a) * 34, hand[1] + Math.sin(a) * 34, hand[0] + Math.cos(a) * 48, hand[1] + Math.sin(a) * 48, 4, '#fff'); }
    }
    this.headPos = hc;
  },

  drawHead(ex) {
    const r = 64;
    // neck headphones
    ctx.beginPath(); ctx.arc(0, 52, 48, 0.1, Math.PI - 0.1); ctx.lineWidth = 10; ctx.strokeStyle = '#222'; ctx.stroke();
    // ears
    circle(-r + 2, 8, 15); fillStroke(HERO.skin, 5); circle(r - 2, 8, 15); fillStroke(HERO.skin, 5);
    ellipse(0, 0, r, r * 1.02); fillStroke(HERO.skin, 6);
    // messy hair
    ctx.beginPath();
    ctx.moveTo(-r + 2, -6);
    for (let k = 0; k <= 8; k++) {
      const a = Math.PI + k / 8 * Math.PI;
      const rr2 = r + 10 + (k % 2 ? 12 : -2);
      ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2 - 6);
    }
    ctx.lineTo(r - 2, -6); ctx.quadraticCurveTo(20, -36, -r + 2, -6);
    fillStroke(HERO.hair, 5);
    // cheeks
    ctx.fillStyle = 'rgba(255,110,110,0.3)'; ellipse(-36, 24, 13, 8); ctx.fill(); ellipse(36, 24, 13, 8); ctx.fill();
    const ey = 2;
    if (ex === 'calm') {
      ctx.fillStyle = INK; ellipse(-22, ey, 7, 9); ctx.fill(); ellipse(22, ey, 7, 9); ctx.fill();
      ctx.fillStyle = '#fff'; circle(-20, ey - 3, 2.5); ctx.fill(); circle(24, ey - 3, 2.5); ctx.fill();
      line(-32, ey - 20, -12, ey - 22, 5, HERO.hair); line(32, ey - 20, 12, ey - 22, 5, HERO.hair);
      ctx.beginPath(); ctx.arc(0, 22, 16, 0.3, Math.PI - 0.3); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    } else if (ex === 'worried') {
      circle(-22, ey, 13); fillStroke('#fff', 4); circle(22, ey, 13); fillStroke('#fff', 4);
      ctx.fillStyle = INK; circle(-20, ey + 2, 6); ctx.fill(); circle(20, ey + 2, 6); ctx.fill();
      line(-34, ey - 18, -12, ey - 26, 5, HERO.hair); line(34, ey - 18, 12, ey - 26, 5, HERO.hair);
      ctx.beginPath(); ctx.moveTo(-16, 36); ctx.quadraticCurveTo(-8, 28, 0, 36); ctx.quadraticCurveTo(8, 44, 16, 34); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    } else if (ex === 'panic') {
      circle(-23, ey - 2, 17); fillStroke('#fff', 4); circle(23, ey - 2, 17); fillStroke('#fff', 4);
      ctx.fillStyle = INK; circle(-23, ey - 2, 4); ctx.fill(); circle(23, ey - 2, 4); ctx.fill();
      line(-38, ey - 30, -14, ey - 24, 5, HERO.hair); line(38, ey - 30, 14, ey - 24, 5, HERO.hair);
      ellipse(0, 38, 16, 18); fillStroke('#7a2030', 5);
      ctx.fillStyle = '#ff8a9a'; ellipse(0, 48, 9, 6); ctx.fill();
    } else if (ex === 'bliss') {
      ctx.beginPath(); ctx.arc(-22, ey + 6, 10, Math.PI * 1.1, Math.PI * 1.9); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
      ctx.beginPath(); ctx.arc(22, ey + 6, 10, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 20, 20, 0.2, Math.PI - 0.2); ctx.closePath(); fillStroke('#7a2030', 5);
    } else { // ko
      [-22, 22].forEach(x => { line(x - 10, ey - 10, x + 10, ey + 10, 5, INK); line(x + 10, ey - 10, x - 10, ey + 10, 5, INK); });
      ctx.beginPath(); ctx.moveTo(-18, 34); ctx.quadraticCurveTo(0, 26, 18, 34); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = '#ff6f8a'; ellipse(10, 42, 8, 12); ctx.fill();
    }
  },

  drawSitting() {
    const L = { kind: 'hero', skin: HERO.skin, shirt: HERO.hoodie, pants: HERO.pants, hair: 'short', hairCol: HERO.hair, fat: 1.1 };
    drawPerson(this.sitX, Y.cush + 20, 1.08, L, Math.sin(performance.now() / 500) * 0.03, { sit: true });
    // overwrite face with a blissful big head
    ctx.save(); ctx.translate(this.sitX, Y.cush + 20 - 1.08 * (170 + 52)); ctx.scale(0.8, 0.8);
    this.drawHead('bliss'); ctx.restore();
    this.headPos = [this.sitX, Y.cush - 220];
  }
};
