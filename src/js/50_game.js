// ===================== game: physics, random events, passengers, render loop =====================
const PHYS = { G: 5.0, LEAN: 8.2, S: 6.0, S_AG: 3.2, D: 1.7, GS: 17, GD: 5.2, FALL: 1.0, DRAIN: 0.36, REGEN: 0.14 };

const Input = { left: false, right: false, grip: false, axis: null, tiltAxis: null };

const G = {
  state: 'menu', route: ROUTES[0], ri: 0, endless: false,
  stop: 0, segT: 0, segLen: 16, t: 0, score: 0, combo: 0, perfects: 0, evCount: 0, revived: false,
  events: [], nextEv: 3, F: 0, cause: 'none', causeT: 0, invuln: 0, targetSpeed: 0.8,
  seats: [], crowd: [], walkers: [], parts: [], pops: [], band: null, splat: null, seatOffer: null, sitT: 0,
  stopNames: [], overT: 0, doneT: 0, ledX: 0, stopping: false,

  agEff() {
    if (this.endless) return Math.min(1, 0.08 + this.stop * 0.055);
    return Math.min(1, this.route.ag + this.stop * 0.025);
  },

  // ---------- setup ----------
  setupScene(route) {
    Scene.city = route.city || 'istanbul';
    Scene.tod = route.tod === 'cycle' ? 'morning' : route.tod;
    Scene.veh = route.veh || 'bus'; Scene.door = Scene.doorT = 0;
    const slots = Scene.seatSlots();
    this.seats = slots.map(x => ({ x, look: Math.random() < 0.72 ? randomLook() : null, bob: rand(0, 6) }));
    this.crowd = [];
    for (let i = 0; i < route.crowd; i++) this.addCrowd(false);
    this.walkers = []; this.parts = []; this.pops = [];
  },
  addCrowd(walkIn) {
    if (this.crowd.length >= 9) return;
    const px = Player.homeX();
    let x, tries = 0;
    do { x = rand(60, VW - 60); tries++; } while (tries < 20 && (Math.abs(x - px) < 90 || this.crowd.some(c => Math.abs(c.tx - x) < 70)));
    this.crowd.push({ x: walkIn ? -60 : x, tx: x, look: randomLook(), ph: rand(0, 6), s: rand(0.74, 0.84), walk: 0, face: null });
  },
  start(route, endless) {
    Snd.init();
    this.route = route; this.endless = !!endless; this.ri = ROUTES.indexOf(route);
    this.stop = 0; this.segT = 0; this.segLen = rand(13, 16); this.t = 0; this.score = 0; this.combo = 0; this.perfects = 0; this.evCount = 0;
    this.revived = false; Scene.doorT = 0; this.events = []; this.nextEv = 3.2; this.F = 0; this.cause = 'none'; this.invuln = 1.5;
    this.band = null; this.splat = null; this.seatOffer = null; this.sitT = 0; this.stopping = false; this.targetSpeed = 0.75;
    const names = STOP_NAMES[route.city || 'istanbul'].slice();
    for (let i = names.length - 1; i > 0; i--) { const j = irand(0, i); [names[i], names[j]] = [names[j], names[i]]; }
    this.stopNames = names;
    if (!endless) this.stopNames[route.stops - 1] = route.to;
    this.setupScene(route);
    Player.reset();
    Scene.speed = 0.2;
    this.state = 'play';
    UI.hud(true);
    this.updateLed();
    Voice.say(LINES.start, 0, true);
    Snd.akbil(1);
    SAVE.played++; save();
  },
  stopName(i) { return this.stopNames[i % this.stopNames.length]; },
  updateLed() {
    const next = this.stopName(this.stop);
    $('#ledText').textContent = this.route.code + '  ' + this.route.from.toLocaleUpperCase('tr') + ' ▸ ' + this.route.to.toLocaleUpperCase('tr') + '   •   SONRAKİ DURAK: ' + next.toLocaleUpperCase('tr') + '   •   ';
  },

  // ---------- events ----------
  schedule() {
    const ag = this.agEff();
    const pool = this.route.ev.filter(e => e !== 'seat' || (!this.seatOffer && !Player.sit && this.seats.some(s => s.look)));
    let type = pick(pool);
    if (this.endless) { // unlock event types gradually
      const order = ['brake', 'turn', 'bump', 'seat', 'teyze', 'surge', 'phone', 'strap'];
      const allowed = order.slice(0, 2 + Math.floor(this.stop / 1.5));
      if (!allowed.includes(type)) type = pick(allowed.filter(t => t !== 'seat' || pool.includes('seat')));
    }
    this.addEvent(type);
    this.nextEv = Math.max(1.0, (3.5 - 2.0 * ag) * rand(0.75, 1.3));
  },
  addEvent(type) {
    const ag = this.agEff();
    const e = { type, age: 0, warn: Math.max(0.6, 1.5 - 0.8 * ag), A: 3.1 + 4.3 * ag, dir: Math.random() < 0.5 ? -1 : 1, maxAbs: 0, done: false, judged: false, fired: {} };
    if (type === 'seat') { this.offerSeat(); return; }
    if (type === 'stop') { e.warn = 1.7; e.A = 2.8 + 2.5 * ag; e.dur = 4.9; this.stopping = true; }
    if (type === 'brake') e.dur = 3.2;
    if (type === 'turn') { e.dur = 1.6 + rand(0, 0.6); e.A *= 0.95; }
    if (type === 'bump') { e.dur = 1.0; e.double = ag > 0.25 && Math.random() < 0.5; e.dir = 0; }
    if (type === 'phone') { e.dur = 5.5; e.warn = 1.0; e.dir = 0; }
    if (type === 'surge') { e.dir = -1; e.dur = 2.4; }
    if (type === 'strap') { e.warn = 1.7; e.dur = 2.6; e.dir = 0; }
    if (type === 'teyze') { e.dur = 99; e.warn = 1.3; this.spawnTeyze(e); }
    this.events.push(e);
    this.evCount++;
    const B = {
      brake: ['KIRMIZI IŞIK!', 'Ani fren geliyor', '#e2403a'],
      turn: [e.dir > 0 ? 'KESKİN VİRAJ SOLA!' : 'KESKİN VİRAJ SAĞA!', 'Kaptan direksiyonu kırıyor', '#ffb000'],
      bump: [e.double ? 'ÇUKUR!' : 'KASİS!', 'Sıkı tutun, el kayar!', '#ffb000'],
      teyze: ['TEYZE GELİYOR!', '"Evladım ben ineceğim!"', '#d94f8c'],
      phone: ['KAPTAN TELEFONDA!', 'Zikzak sürüş başlıyor', '#7a4fc9'],
      surge: ['ARKAYA DÖRTLEYELİM!', 'Kalabalık geriye itiyor', '#ff7a2f'],
      strap: ['ASKI ÇATIRDIYOR!', 'Kopmak üzere, dengede dur!', '#8b5e3c'],
      stop: ['DURAK: ' + this.stopName(this.stop).toLocaleUpperCase('tr'), this.isLastStop() ? 'Son durak, dayan!' : 'Fren, kapı, kalabalık', '#3f7fd9']
    }[type];
    const arrow = (type === 'bump' || type === 'phone' || type === 'strap') ? 0 : e.dir === 0 ? 0 : (type === 'teyze' ? e.dir : e.dir);
    this.showBand(B[0], B[1], B[2], (type === 'brake' || type === 'stop') ? 1 : arrow, e.warn + 0.6);
    Snd.warn();
    if (type === 'strap') Snd.creak();
    if (type === 'phone') { Snd.ring(); setTimeout(() => Voice.say(pick(LINES.phone), 0), 600); }
    if (type === 'surge') Voice.say(pick(LINES.surge), 0, true);
    if (type === 'teyze') Voice.say(pick(LINES.teyze), 1, true);
  },
  isLastStop() { return !this.endless && this.stop === this.route.stops - 1; },
  showBand(text, sub, col, dir, dur) { this.band = { text, sub, col, dir, t: 0, dur }; },

  // force from one event at its active time `a` (s since the warning ended)
  eventForce(e, a, dt) {
    const A = e.A, ramp = x => clamp(x, 0, 1);
    switch (e.type) {
      case 'brake':
        if (!e.fired.hit) { e.fired.hit = 1; Snd.squeal(0.9); Scene.shake = 0.7; vibrate(80); Voice.say(pick(LINES.brake), 2); this.crowdFace('o'); }
        if (a < 0.85) { this.targetSpeed = 0; this.setCause('brake'); return A * ramp(a / 0.12); }
        if (a < 1.2) return -A * 0.45 * Math.sin((a - 0.85) / 0.35 * Math.PI);
        if (a < 1.9) { if (!e.fired.g) { e.fired.g = 1; this.showBand('YEŞİL YANDI!', 'Kaptan gaza basıyor', '#4fd67e', -1, 0.9); Snd.horn(); } return 0; }
        this.targetSpeed = 0.85;
        if (a < 3.1) { this.setCause('accel'); return -A * 0.5 * Math.sin((a - 1.9) / 1.2 * Math.PI); }
        e.done = true; return 0;
      case 'turn':
        if (!e.fired.hit) { e.fired.hit = 1; Snd.squeal(0.5); Voice.say(pick(LINES.turn), 2); }
        if (a < e.dur) { this.setCause('turn'); Scene.roll = -e.dir * 0.05 * Math.sin(a / e.dur * Math.PI); return e.dir * A * 0.9 * Math.pow(Math.sin(a / e.dur * Math.PI), 0.7); }
        Scene.roll = 0; e.done = true; return 0;
      case 'bump': {
        const hit = (k) => {
          Snd.bump(); Scene.shake = 0.9; vibrate(60); Player.hopV = -520;
          if (!Player.grip && Player.holding() && !Player.sit) { Player.slip = 0.75; this.pop('ELİN KAYDI!', '#ff4a4a', 44); }
          e.kick = (Math.random() < 0.5 ? -1 : 1) * A * 0.7;
          if (k === 0) Voice.say(pick(LINES.bump), 2);
        };
        if (!e.fired.a) { e.fired.a = 1; hit(0); }
        if (e.double && a > 0.45 && !e.fired.b) { e.fired.b = 1; hit(1); }
        this.setCause('bump');
        const local = e.double && a > 0.45 ? a - 0.45 : a;
        if (a > (e.double ? 1.4 : 1.0)) { e.done = true; return 0; }
        return local < 0.22 ? e.kick : 0;
      }
      case 'phone': {
        if (a > e.dur) { e.done = true; return 0; }
        this.setCause('phone');
        Scene.roll = vnoise(a * 2.2 + 7) * 0.03;
        return A * 0.9 * vnoise(a * 1.9 + e.dir * 13) * 1.3;
      }
      case 'surge':
        if (a > e.dur) { e.done = true; return 0; }
        if (!e.fired.hit) { e.fired.hit = 1; this.crowdFace('o'); Scene.shake = 0.3; }
        this.setCause('surge');
        this.crowd.forEach(c => c.push = -Math.sin(a / e.dur * Math.PI) * 40);
        return -A * 0.7 * Math.sin(a / e.dur * Math.PI);
      case 'strap':
        if (!e.fired.hit) { e.fired.hit = 1; Snd.snap(); Player.noStrap = e.dur; Scene.shake = 0.4; vibrate(100); this.pop('ASKI KOPTU!', '#ff4a4a', 48); Voice.say(pick(LINES.strap), 2); this.burst(Player.homeX() + 70, Y.rail + 60, 'spark', 10); }
        if (a > e.dur) { e.done = true; this.pop('YENİ ASKI!', '#6dff9b', 36); Snd.pop(); return 0; }
        this.setCause('strap');
        return vnoise(a * 3) * A * 0.35;
      case 'teyze': {
        const w = e.walker;
        if (!w || w.gone) { e.done = true; return 0; }
        const d = Math.abs(w.x - Player.fx);
        if (d < 130 && !Player.sit) {
          if (!e.fired.hit) { e.fired.hit = 1; Snd.cart(); vibrate(40); }
          this.setCause('teyze');
          w.slow = 0.45;
          return w.dir * A * 0.75 * (1 - d / 130 * 0.4);
        }
        w.slow = 1;
        return 0;
      }
      case 'stop': {
        if (a < 1.3) { this.targetSpeed = 0; this.setCause('stop'); return A * 0.55 * ramp(a / 0.2); }
        if (a < 1.6) return -A * 0.3 * Math.sin((a - 1.3) / 0.3 * Math.PI);
        if (a < 3.6) {
          if (!e.fired.door) { e.fired.door = 1; Snd.door(); Scene.doorT = 1; this.stopReached(); }
          if (!e.fired.k1 && a > 2.3) { e.fired.k1 = 1; Snd.akbil(Math.random() < 0.3 ? 2 : 1); }
          if (!e.fired.k2 && a > 2.9) { e.fired.k2 = 1; Snd.akbil(1); }
          return 0;
        }
        if (this.state !== 'play') return 0;
        if (!e.fired.go) { e.fired.go = 1; Snd.door(); Scene.doorT = 0; this.targetSpeed = 0.8; }
        if (a < 4.9) { this.setCause('accel'); return -A * 0.5 * Math.sin((a - 3.6) / 1.3 * Math.PI); }
        e.done = true; this.stopping = false; this.segT = 0; this.segLen = rand(12, 16); this.nextEv = 2.2;
        return 0;
      }
    }
    e.done = true; return 0;
  },
  setCause(c) { this.cause = c; this.causeT = 0.9; },

  stopReached() {
    this.stop++;
    const bonus = 200 * this.stop;
    this.score += bonus;
    this.pop('DURAK GEÇİLDİ! +' + bonus, '#ffcf3d', 40);
    if (!this.endless && this.stop >= this.route.stops) { this.finishRoute(); return; }
    Voice.say(pick(LINES.stop), 0, true);
    // a few get off, more get on
    if (this.crowd.length && Math.random() < 0.4) this.crowd.splice(irand(0, this.crowd.length - 1), 1);
    this.addCrowd(true);
    if (this.agEff() > 0.4) this.addCrowd(true);
    if (this.route.tod === 'cycle') Scene.tod = TODS[Math.floor(this.stop / 3) % 4];
    this.updateLed();
  },

  spawnTeyze(e) {
    const dir = e.dir; // she walks in this direction and pushes you that way
    const w = { kind: 'teyze', look: randomLook('teyze'), x: dir > 0 ? -140 : VW + 140, dir, sp: 200 + this.agEff() * 80, slow: 1, walk: 0, y: Y.feet + 30, s: 0.95, cart: true, front: true };
    this.walkers.push(w);
    e.walker = w;
  },
  offerSeat() {
    const occ = this.seats.filter(s => s.look);
    if (!occ.length) return;
    const seat = pick(occ);
    const leaver = { kind: 'leaver', look: seat.look, x: seat.x, dir: -1, sp: 220, slow: 1, walk: 0, y: Y.npcFeet, s: 0.82 };
    this.walkers.push(leaver);
    seat.look = null;
    const fromRight = seat.x < VW / 2;
    const rival = { kind: 'rival', look: randomLook('uncle'), x: fromRight ? VW + 80 : -80, dir: fromRight ? -1 : 1, sp: 0, slow: 1, walk: 0, y: Y.npcFeet, s: 0.82, target: seat };
    const T = Math.max(1.6, 2.6 - this.agEff());
    rival.sp = Math.abs(seat.x - rival.x) / T;
    this.walkers.push(rival);
    this.seatOffer = { seat, rival, t: 0, T };
    this.showBand('BOŞ KOLTUK!', 'Hemen dokun, otur!', '#4fd67e', 0, 1.4);
    Snd.coin();
  },
  takeSeat() {
    const o = this.seatOffer;
    if (!o || Player.fallen || this.state !== 'play') return false;
    this.seatOffer = null;
    o.rival.dir *= -1; o.rival.face = 'angry'; o.rival.target = null; o.rival.sp = 160;
    Player.sit = true; Player.sitX = o.seat.x; Player.th = 0; Player.om = 0;
    o.seat.mine = true;
    this.sitT = 5;
    this.pop('OTURDUN! 🪑', '#6dff9b', 46);
    this.score += 100;
    Snd.fanfare(); vibrate(30);
    return true;
  },
  standUp() {
    Player.sit = false;
    const s = this.seats.find(s => s.mine);
    if (s) { s.mine = false; s.look = randomLook('teyze'); }
    Player.fx = Player.homeX(); Player.th = 0; Player.om = 0; this.invuln = 0.8;
    Voice.say(pick(LINES.seat), 1, true);
    this.pop('"Kalk evladım!"', '#d94f8c', 40);
  },

  crowdFace(f) { this.crowd.forEach(c => { c.face = f; c.faceT = 1.2; }); this.seats.forEach(s => { s.face = f; s.faceT = 1.2; }); },
  pop(text, col, size) { this.pops.push({ text, col, size: size || 36, t: 0, x: VW / 2, y: 470 + this.pops.length * 50 }); },
  burst(x, y, type, n) {
    for (let i = 0; i < n; i++) this.parts.push({ x, y, vx: rand(-260, 260), vy: rand(-380, -80), life: rand(0.5, 1.0), t: 0, type });
  },

  // ---------- main update ----------
  update(dt) {
    if (this.state === 'pause') return;
    const playing = this.state === 'play';
    this.t += dt;
    let F = 0;
    if (playing) {
      // event scheduling
      if (!Player.fallen) {
        this.segT += dt;
        const forceEvents = this.events.filter(e => e.type !== 'teyze' || !e.done);
        if (!this.stopping && this.segT > this.segLen && !forceEvents.length) this.addEvent('stop');
        else if (!this.stopping && this.invuln <= 0) {
          this.nextEv -= dt;
          const busy = this.events.length > 0;
          const overlapOK = this.agEff() > 0.65 && this.events.length < 2 && Math.random() < 0.004;
          if (this.nextEv <= 0 && (!busy || overlapOK)) this.schedule();
        }
      }
      for (const e of this.events) {
        e.age += dt;
        const a = e.age - e.warn;
        if (a >= 0 && !e.done) F += this.eventForce(e, a, dt);
        if (a >= 0) e.maxAbs = Math.max(e.maxAbs, Math.abs(Player.th));
        if (e.done && !e.judged) {
          e.post = (e.post || 0) + dt;
          if (e.post > 0.35) this.judge(e);
        }
      }
      this.events = this.events.filter(e => !e.judged);
      // background road noise & crowd jostle
      const ag = this.agEff();
      F += vnoise(this.t * 1.3) * (0.35 + 1.1 * ag) + vnoise(this.t * 2.7 + 50) * this.crowd.length * 0.1;
      this.causeT -= dt;
      if (this.causeT <= 0) this.cause = this.crowd.length > 4 ? 'crowd' : 'none';
      if (!this.stopping && this.events.every(e => e.type !== 'brake')) this.targetSpeed = 0.7 + ag * 0.3;
    } else if (this.state === 'menu') {
      F = vnoise(this.t * 0.9) * 2.2;
      this.targetSpeed = 0.6;
    }
    this.F = F;
    Scene.update(dt, F, this.targetSpeed);
    if (Math.abs(Scene.roll) > 0 && !this.events.some(e => e.type === 'turn' || e.type === 'phone')) Scene.roll *= Math.exp(-dt * 4);
    Snd.engine(Scene.speed, this.state === 'play' || this.state === 'menu' || this.state === 'over');

    this.updatePlayer(dt, F, playing);
    this.updatePeople(dt);
    this.updateFx(dt);

    if (playing && !Player.fallen) {
      const mult = 1 + Math.min(this.combo, 10) * 0.1;
      this.score += dt * (Player.sit ? 18 : 9) * (1 + this.stop * 0.2) * mult;
      if (this.seatOffer) {
        this.seatOffer.t += dt;
        if (this.seatOffer.t > this.seatOffer.T) { // the uncle got it
          const o = this.seatOffer; this.seatOffer = null;
          o.seat.look = o.rival.look; o.rival.gone = true;
          this.pop('Dayı kaptı! 😤', '#ff9a3d', 38);
        }
      }
      if (Player.sit) { this.sitT -= dt; if (this.sitT <= 0) this.standUp(); }
    }
    if (this.state === 'fall') {
      this.overT += dt;
      if (this.splat) this.splat.t += dt;
      if (this.overT > 1.7) { this.state = 'over'; UI.showOver(); }
    }
    if (this.state === 'finish') { this.doneT += dt; if (this.doneT > 1.4) { this.state = 'done'; UI.showDone(); } }
  },

  judge(e) {
    e.judged = true;
    if (e.type === 'teyze' && !e.fired.hit) return; // she never reached you
    if (Player.fallen) return;
    if (e.maxAbs < 0.5) {
      this.combo++; this.perfects++;
      const pts = Math.round(100 * (1 + this.combo * 0.25));
      this.score += pts;
      this.pop(this.combo > 2 ? 'KUSURSUZ x' + this.combo + '! +' + pts : 'KUSURSUZ! +' + pts, '#6dff9b', 44);
      Snd.perfect(this.combo);
      if (this.combo % 5 === 0) Voice.say(pick(LINES.perfect), 1);
    } else if (e.maxAbs > 0.78) {
      this.score += 150; this.perfects += 0.5;
      this.pop('KIL PAYI! +150', '#ffcf3d', 42);
      Snd.coin();
    } else {
      if (this.combo > 2) this.pop('Kombo bitti', '#ff9a9a', 30);
      this.combo = 0;
    }
  },

  updatePlayer(dt, F, playing) {
    const P = Player;
    // input -> lean
    let target = 0;
    if (this.state === 'menu') target = clamp(-P.th * 2.6 - P.om * 0.6, -1, 1);
    else if (Input.tiltAxis !== null && SAVE.tilt) target = Input.tiltAxis;
    else if (Input.axis !== null) target = Input.axis;
    else target = (Input.right ? 1 : 0) - (Input.left ? 1 : 0);
    P.u += (target - P.u) * Math.min(1, dt * 11);
    // grip & stamina
    const wantGrip = playing && Input.grip && !P.tired && P.holding() && !P.sit;
    P.grip = wantGrip && P.stam > 0;
    if (P.sit) P.stam = Math.min(1, P.stam + dt * 0.5);
    else if (P.grip) { P.stam -= dt * PHYS.DRAIN; if (P.stam <= 0) { P.stam = 0; P.tired = true; P.grip = false; this.pop('KOLUN KRAMP GİRDİ!', '#ff4a4a', 36); } }
    else P.stam = Math.min(1, P.stam + dt * PHYS.REGEN);
    if (P.tired && P.stam > 0.3) P.tired = false;
    P.slip = Math.max(0, P.slip - dt);
    P.noStrap = Math.max(0, P.noStrap - dt);
    {
      if (!P.fallen && !P.sit) {
        const ag = this.state === 'menu' ? 0 : this.agEff();
        let S = 2.8, D = 1.0; // no strap: you still brace on neighbours
        if (P.holding()) { S = P.grip ? PHYS.GS : PHYS.S - PHYS.S_AG * ag; D = P.grip ? PHYS.GD : PHYS.D; }
        const acc = PHYS.G * Math.sin(P.th) + F * Math.cos(P.th) + P.u * PHYS.LEAN - S * P.th - D * P.om - 0.5 * P.om;
        P.om += acc * dt;
        P.th += P.om * dt;
        if (this.invuln > 0) { this.invuln -= dt; if (Math.abs(P.th) > 0.75) { P.th = sgn(P.th) * 0.75; P.om *= 0.5; } }
        if (playing && Math.abs(P.th) > PHYS.FALL) this.fall();
        if (this.state === 'menu' && Math.abs(P.th) > 0.8) { P.th = sgn(P.th) * 0.8; P.om = 0; }
      }
    }
    P.anim(dt, F);
    // sweat
    P.sweatT -= dt;
    if (!P.fallen && P.headPos && (P.grip || Math.abs(P.th) > 0.4 || P.tired) && P.sweatT <= 0) {
      P.sweatT = P.grip ? 0.08 : 0.16;
      this.parts.push({ x: P.headPos[0] + rand(-60, 60), y: P.headPos[1] - rand(20, 60), vx: rand(-120, 120), vy: rand(-220, -60), life: 0.7, t: 0, type: 'sweat' });
    }
  },

  fall() {
    const P = Player;
    P.fallen = true; P.grip = false;
    P.om = sgn(P.th) * 3;
    this.state = 'fall'; this.overT = 0;
    Snd.thud(); vibrate(350); Scene.shake = 1.2;
    setTimeout(() => Voice.say(pick(LINES.fall), 0, true), 350);
    this.crowdFace('o');
    this.burst(P.fx + sgn(P.th) * 300, Y.feet - 30, 'dust', 14);
    this.deathCause = this.cause;
    if ((this.cause === 'brake' || this.cause === 'stop') && P.th > 0) { this.splat = { t: -0.45 }; setTimeout(() => Snd.squeak(), 900); }
    else this.splat = null;
    UI.hud(false);
  },
  revive() {
    const P = Player;
    P.fallen = false; P.th = 0; P.om = 0; P.fx = P.homeX(); P.stam = 1; P.tired = false; P.slip = 0; P.noStrap = 0;
    this.events = []; this.stopping = false; this.segT = Math.min(this.segT, this.segLen - 4); this.nextEv = 2.5;
    this.walkers = this.walkers.filter(w => w.kind !== 'teyze');
    this.invuln = 2.5; this.revived = true; this.splat = null; this.band = null; Scene.roll = 0;
    this.state = 'play';
    UI.hud(true);
    this.pop('KALKTIN! DEVAM!', '#6dff9b', 46);
    Voice.say('Hadi kalk, bir şey olmadı!', 2, true);
  },
  finishRoute() {
    this.state = 'finish'; this.doneT = 0;
    Snd.fanfare(); Voice.say(LINES.done[0], 0, true);
    const ratio = this.evCount ? this.perfects / this.evCount : 1;
    const stars = 1 + (ratio >= 0.35 ? 1 : 0) + (ratio >= 0.65 ? 1 : 0);
    this.lastStars = stars;
    if (!this.endless) {
      SAVE.stars[this.ri] = Math.max(SAVE.stars[this.ri] || 0, stars);
      SAVE.unlocked = Math.max(SAVE.unlocked, Math.min(ROUTES.length, this.ri + 2));
    }
    this.score += 500;
    save();
    UI.hud(false);
  },

  updatePeople(dt) {
    const now = this.t;
    for (const c of this.crowd) {
      if (c.x < c.tx - 2) { c.x += 220 * dt; c.walk += dt * 9; } else { c.x = c.tx; c.walk = 0; }
      c.push = lerp(c.push || 0, 0, dt * 2);
      if (c.faceT > 0) { c.faceT -= dt; if (c.faceT <= 0) c.face = null; }
    }
    for (const s of this.seats) if (s.faceT > 0) { s.faceT -= dt; if (s.faceT <= 0) s.face = null; }
    for (const w of this.walkers) {
      w.walk += dt * 8 * w.slow;
      if (w.kind === 'rival' && w.target) {
        w.x += w.dir * w.sp * dt;
        if ((w.dir > 0 && w.x >= w.target.x) || (w.dir < 0 && w.x <= w.target.x)) w.x = w.target.x;
      } else w.x += w.dir * w.sp * w.slow * dt;
      if (w.x < -220 || w.x > VW + 220) w.gone = true;
    }
    this.walkers = this.walkers.filter(w => !w.gone);
  },
  updateFx(dt) {
    for (const p of this.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; }
    this.parts = this.parts.filter(p => p.t < p.life);
    for (const p of this.pops) { p.t += dt; p.y -= 40 * dt; }
    this.pops = this.pops.filter(p => p.t < 1.4);
    if (this.band) { this.band.t += dt; if (this.band.t > this.band.dur) this.band = null; }
    this.ledX -= dt * 70;
  },

  // ---------- render ----------
  render() {
    const k = SCALE * DPR;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.fillStyle = '#1d1430'; ctx.fillRect(0, 0, VW, VH);
    ctx.save();
    ctx.translate(Scene.shx, Scene.shy);
    const cx = VW / 2, cy = OY + 640;
    ctx.translate(cx, cy); ctx.rotate(Scene.roll); ctx.scale(1 + Math.abs(Scene.roll) * 1.2, 1 + Math.abs(Scene.roll) * 1.2); ctx.translate(-cx, -cy);
    ctx.translate(0, OY);
    Scene.drawBack();
    Scene.rail();
    Scene.straps(Player.homeX() + 70);
    // seats and seated passengers
    const seatGlow = this.seatOffer && this.seatOffer.seat;
    for (const s of this.seats) Scene.seatBack(s.x, s === seatGlow);
    for (const s of this.seats) {
      Scene.seatCushion(s.x);
      if (s.look && !s.mine) drawPerson(s.x, Y.cush + 20 - Math.max(0, Math.sin(this.t * 7 + s.bob) * Scene.shake * 14), 0.78, s.look, Scene.sway * 0.25, { sit: true, face: s.face });
    }
    if (Player.sit) Player.draw();
    if (seatGlow) {
      const t = this.seatOffer.t / this.seatOffer.T;
      ctx.save(); ctx.translate(seatGlow.x, Y.seatT + 90);
      ctx.beginPath(); ctx.arc(0, 0, 50, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - t)); ctx.lineWidth = 10; ctx.strokeStyle = '#6dff9b'; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '900 30px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('👆', 0, 2 + Math.sin(this.t * 10) * 5);
      ctx.restore();
    }
    Scene.poles();
    // back-layer walkers (leavers, rival uncle) then standing crowd
    for (const w of this.walkers) if (!w.front) drawPerson(w.x, w.y, w.s, w.look, Scene.sway * 0.5, { walk: w.walk, face: w.face });
    const crowd = this.crowd.slice().sort((a, b) => a.s - b.s);
    for (const c of crowd) drawPerson(c.x + (c.push || 0), Y.npcFeet - (1 - c.s) * 60, c.s, c.look, Scene.sway * (0.7 + 0.3 * Math.sin(c.ph)) + Math.sin(this.t * 1.3 + c.ph) * 0.04, { hold: c.walk === 0, walk: c.walk, face: c.face });
    if (!Player.sit) Player.draw();
    for (const w of this.walkers) if (w.front) {
      const lean = w.dir * 0.12;
      drawPerson(w.x, w.y, w.s, w.look, lean, { walk: w.walk, face: w.slow < 1 ? 'angry' : null });
      if (w.cart) drawCart(w.x + w.dir * 120, w.y, 0.9, w.walk * 0.6);
    }
    // particles
    for (const p of this.parts) {
      const a = 1 - p.t / p.life;
      ctx.globalAlpha = a;
      if (p.type === 'sweat') { const g = ctx.createRadialGradient(p.x - 2, p.y - 2, 0, p.x, p.y, 10); g.addColorStop(0, '#fff'); g.addColorStop(.3, 'rgba(200,235,255,.85)'); g.addColorStop(1, 'rgba(90,160,215,.75)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI); ctx.quadraticCurveTo(p.x - 6, p.y - 7, p.x, p.y - 17); ctx.quadraticCurveTo(p.x + 6, p.y - 7, p.x + 7, p.y); ctx.fill(); }
      else if (p.type === 'dust') { const r = 34 * (1 + p.t * 1.6), g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); g.addColorStop(0, 'rgba(205,196,178,.5)'); g.addColorStop(1, 'rgba(205,196,178,0)'); ctx.fillStyle = g; ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2); }
      else { ctx.fillStyle = '#ffcf3d'; ctx.fillRect(p.x, p.y, 8, 8); }
      ctx.globalAlpha = 1;
    }
    // dizzy stars over a fallen hero
    if (Player.fallen && Player.headPos) {
      for (let i = 0; i < 4; i++) {
        const a = this.t * 4 + i * TAU / 4;
        ctx.fillStyle = '#ffcf3d'; ctx.font = '36px Arial'; ctx.textAlign = 'center';
        ctx.fillText('★', Player.headPos[0] + Math.cos(a) * 80, Player.headPos[1] - 70 + Math.sin(a) * 22);
      }
    }
    ctx.restore();
    // ----- screen space -----
    this.renderOverlay();
  },
  renderOverlay() {
    // speed lines on strong forces
    const f = Math.abs(this.F);
    if (f > 2.5 && this.state === 'play') {
      ctx.strokeStyle = 'rgba(255,255,255,' + Math.min(0.6, (f - 2.5) * 0.12) + ')'; ctx.lineWidth = 4;
      for (let i = 0; i < 14; i++) {
        const y = hash(i + Math.floor(this.t * 12)) * VH, x = hash(i * 3 + Math.floor(this.t * 12)) * VW;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - sgn(this.F) * (80 + f * 25), y); ctx.stroke();
      }
    }
    // danger vignette
    const dang = this.state === 'play' && !Player.sit ? clamp((Math.abs(Player.th) - 0.5) / 0.5, 0, 1) : 0;
    if (dang > 0) {
      const g = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.3, VW / 2, VH / 2, VH * 0.75);
      g.addColorStop(0, 'rgba(255,0,0,0)'); g.addColorStop(1, 'rgba(255,30,30,' + (0.45 * dang) + ')');
      ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    }
    // warning band
    if (this.band) {
      const b = this.band, t = b.t;
      const slide = Math.min(1, t / 0.18), out = b.dur - t < 0.2 ? (b.dur - t) / 0.2 : 1;
      const y = VH * 0.36;
      ctx.save();
      ctx.globalAlpha = out;
      ctx.translate((1 - slide) * -VW, y);
      ctx.rotate(-0.04);
      ctx.fillStyle = b.col; ctx.fillRect(-40, -62, VW + 80, 124);
      ctx.save(); ctx.beginPath(); ctx.rect(-40, -62, VW + 80, 124); ctx.clip();
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      for (let x = -80 + (t * 160) % 80; x < VW + 80; x += 80) { ctx.beginPath(); ctx.moveTo(x, -62); ctx.lineTo(x + 40, -62); ctx.lineTo(x, 62); ctx.lineTo(x - 40, 62); ctx.fill(); }
      ctx.restore();
      ctx.fillStyle = INK; ctx.fillRect(-40, -66, VW + 80, 8); ctx.fillRect(-40, 58, VW + 80, 8);
      const blink = Math.floor(t * 8) % 2 === 0;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '900 ' + Math.min(52, VW / 12) + 'px Arial Black, Arial';
      ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.strokeText(b.text, VW / 2, -14);
      ctx.fillStyle = blink ? '#fff' : '#fff3b0'; ctx.fillText(b.text, VW / 2, -14);
      ctx.font = 'bold 26px Arial'; ctx.fillStyle = INK; ctx.fillText(b.sub, VW / 2, 34);
      if (b.dir) { // arrow = where you'll be thrown
        const ax = b.dir > 0 ? VW - 70 : 70;
        ctx.save(); ctx.translate(ax + Math.sin(t * 14) * 8 * b.dir, -10); ctx.scale(b.dir, 1);
        ctx.beginPath(); ctx.moveTo(-34, -20); ctx.lineTo(4, -20); ctx.lineTo(4, -40); ctx.lineTo(40, 0); ctx.lineTo(4, 40); ctx.lineTo(4, 20); ctx.lineTo(-34, 20); ctx.closePath();
        fillStroke('#fff', 6); ctx.restore();
      }
      ctx.restore();
    }
    // floating texts
    for (const p of this.pops) {
      const a = p.t < 0.15 ? p.t / 0.15 : 1 - Math.max(0, p.t - 1.0) / 0.4;
      const sc = p.t < 0.15 ? 0.6 + p.t / 0.15 * 0.5 : 1.1 - Math.min(0.1, (p.t - 0.15));
      ctx.save(); ctx.globalAlpha = clamp(a, 0, 1);
      ctx.translate(VW / 2, OY + p.y + 260); ctx.scale(sc, sc);
      ctx.font = '900 ' + p.size + 'px Arial Black, Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.strokeText(p.text, 0, 0);
      ctx.fillStyle = p.col; ctx.fillText(p.text, 0, 0);
      ctx.restore();
    }
    // seat timer
    if (Player.sit && this.state === 'play') {
      ctx.font = '900 34px Arial'; ctx.textAlign = 'center'; ctx.lineWidth = 8; ctx.strokeStyle = INK;
      const s = 'Oturuyorsun: ' + Math.ceil(this.sitT) + ' sn';
      ctx.strokeText(s, VW / 2, VH * 0.62); ctx.fillStyle = '#6dff9b'; ctx.fillText(s, VW / 2, VH * 0.62);
    }
    // face squashed on the windscreen
    if (this.splat && this.splat.t > 0) this.drawSplat(this.splat.t);
  },
  /** Face pressed against the windscreen: breath fog, squashed face, both palms. */
  drawSplat(t) {
    const a = Math.min(1, t / .12), slide = Math.max(0, t - .6) * 60, sq = 1 + Math.max(0, .2 - t) * 2, cx = VW / 2, cy = VH * .42 + slide;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(150,190,215,.30)'; ctx.fillRect(0, 0, VW, VH);
    [[-1, .36], [1, .40]].forEach(([s, y]) => { ctx.save(); ctx.translate(cx + s * Math.min(300, VW * .40), VH * y + slide); if (s > 0) ctx.scale(-1, 1); ctx.rotate(-.2); spr(skinned('hand_open', '#f7cdb0'), 0, 0, 3, 3.2, 92); ctx.restore(); });
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1.25 * sq, .86 / sq); head3('hero_1', 0, 0, 200, 2); ctx.restore();
    let g = ctx.createRadialGradient(cx, cy + 130, 10, cx, cy + 130, 270); g.addColorStop(0, 'rgba(240,248,255,.34)'); g.addColorStop(.5, 'rgba(235,245,252,.14)'); g.addColorStop(1, 'rgba(235,245,252,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    g = ctx.createLinearGradient(0, 0, VW, VH); g.addColorStop(.2, 'rgba(255,255,255,0)'); g.addColorStop(.32, 'rgba(255,255,255,.22)'); g.addColorStop(.40, 'rgba(255,255,255,.03)'); g.addColorStop(.44, 'rgba(255,255,255,.14)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    ctx.font = '900 54px Arial Black, Arial'; ctx.textAlign = 'center'; ctx.lineWidth = 10; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.strokeText('CIIIIIK!', cx, VH * .75); ctx.fillStyle = '#ffcf3d'; ctx.fillText('CIIIIIK!', cx, VH * .75); ctx.restore();
  }
};

// ---------- loop ----------
let lastT = performance.now();
function frame(now) {
  const rdt = (now - lastT) / 1000, dt = Math.min(0.05, rdt);
  lastT = now;
  // fixed sub-steps keep the balance physics stable
  const n = Math.ceil(dt / (1 / 120));
  for (let i = 0; i < n; i++) G.update(dt / n);
  UI.tick(dt);
  G.render();
  Post.frame(now / 1000 % 1000, rdt);
  requestAnimationFrame(frame);
}
