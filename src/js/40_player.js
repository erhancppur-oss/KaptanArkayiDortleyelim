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

};
