// ===================== audio: everything is modelled on the device (07_synth) + Turkish voice lines =====================
const { Dsp, Dsp: D, seg, grains, bubble, mallet } = SynthLib;
/** Bağlama string: bright plucked wire with a pear-wood body. */
const saz = (f, sec) => {
  const sr = D.sr, o = D.buf(sec);
  for (const det of [1, 1.004, 2.003]) { const N = sr / (f * det), n = Math.floor(N), fr = N - n, d = new Float32Array(n + 1); let l = 0; for (let i = 0; i <= n; i++) { l += ((Math.random() * 2 - 1) - l) * .82; d[i] = l; } let p = 0, pv = 0; const g = det > 1.5 ? .35 : .6; for (let i = 0; i < o.length; i++) { const a = d[p], b = d[(p + 1) % (n + 1)], v = a * (1 - fr) + b * fr; d[p] = (v * .62 + pv * .38) * .9975; pv = v; o[i] += v * g; p = (p + 1) % (n + 1); } }
  const y = D.buf(sec); D.mix(y, o, .7); D.mix(y, D.bp(o, 520, 4), .4); D.mix(y, D.bp(o, 1900, 3), .35); D.noise(y, 0, .006, .8, 1500, 9000); return y;
};
/** Seamless loop: the tail is cross-faded into the head. */
const loopIt = (x, fade) => { const n = (fade * D.sr) | 0, L = x.length - n, o = new Float32Array(L); for (let i = 0; i < L; i++) o[i] = i < n ? x[i] * Math.sqrt(i / n) + x[L + i] * Math.sqrt(1 - i / n) : x[i]; return o; };
const BUS_SOUNDS = {
  // six-cylinder diesel at 700 rpm: 35 firings a second, each a knock through the engine cover, plus fan and turbo air
  engine: [1, () => {
    const f = 35, cyc = 48, L = cyc / f, o = D.buf(L + .1), sr = D.sr, amp = [1, .86, .94, .80, .97, .88];
    for (let k = 0; k < cyc + 3; k++) { const t = k / f, a = amp[k % 6] * (.95 + Math.random() * .1); D.modes(o, t, [[58, .016, 1.1 * a], [116, .012, .7 * a], [212, .008, .42 * a], [395, .005, .22 * a], [910, .0025, .10 * a]], 1, .35); D.noise(o, t, .012, .16 * a, 300, 2600, .0005, 6); }
    const w = D.buf(L + .1); for (let i = 0; i < w.length; i++) w[i] = Math.random() * 2 - 1; D.mix(o, D.bp(w, 420, 1.2), .03); return D.norm(loopIt(o.subarray(0, ((L + .1) * sr) | 0), .1), .8);
  }],
  // tyres on worn asphalt, body panels humming
  road: [1, () => { const L = 4.4, r = D.buf(L), o = D.buf(L); let b = 0; for (let i = 0; i < r.length; i++) { b += ((Math.random() * 2 - 1) - b) * .10; r[i] = b * 3; } D.mix(o, D.bp(r, 92, 2), 1); D.mix(o, D.bp(r, 240, 1.4), .5); D.mix(o, D.bp(r, 880, 1), .16); for (let k = 0; k < 9; k++) D.modes(o, Math.random() * 3.8, [[140 + Math.random() * 80, .03, .5], [620, .012, .15]]); return D.norm(loopIt(o, .4), .7); }],
  // passengers murmuring
  crowd: [1, () => {
    const L = 7, o = D.buf(L); for (let k = 0; k < 26; k++) { const p = k % 2 ? 118 + Math.random() * 40 : 205 + Math.random() * 60, d = .5 + Math.random() * .9, v = D.voice(d, (t) => p * (1 + .10 * Math.sin(t * 9 + k)), [[(t) => 430 + 260 * Math.sin(t * 13 + k), 5, 1], [(t) => 1250 + 420 * Math.sin(t * 9 + k * 2), 7, .5]], (t) => Math.pow(Math.abs(Math.sin(t * (12 + k % 4))), .7) * Math.min(1, t * 9, (d - t) * 9), .06); D.mix(o, v, .35 + Math.random() * .4, Math.random() * (L - d)); }
    return D.norm(loopIt(D.bp(o, 620, .7), .6), .6);
  }, .35],
  // drum brake squeal: stick-slip tone with a rough edge, falling as the bus stops
  squeal: [2, (n) => { const L = 1.15 - n * .3, o = D.buf(L), sr = D.sr, ph = [0, 0, 0], F = [2280 + n * 170, 2347 + n * 170, 3410]; let j = 0; for (let i = 0; i < o.length; i++) { const t = i / sr, e = Math.min(1, t * 14) * Math.pow(Math.max(0, 1 - t / L), .6); if (!(i & 63)) j = j * .9 + (Math.random() - .5) * .02; let v = 0; for (let k = 0; k < 3; k++) { ph[k] += TAU * F[k] * (1 - .10 * t / L + j) / sr; v += Math.sin(ph[k] + .9 * Math.sin(ph[k])) * [.6, .5, .22][k]; } o[i] = v * e * (.72 + .28 * Math.sin(t * TAU * 31)); } D.noise(o, 0, L * .9, .7, 180, 900, .05, 2); return D.norm(o, .6); }, .25],
  air: [3, (i) => { const L = .75 + i * .22, o = D.buf(L); D.noise(o, 0, L, 1.1, 1500, 9500, .008, 3.2); D.noise(o, 0, .05, 1, 200, 2400, .001, 5); D.modes(o, L * .8, [[300, .02, .22], [840, .01, .14]]); return D.norm(o, .6); }, .2],
  // folding door: valve, rubber slap, metal latch
  door: [2, (i) => { const o = D.buf(1.5); D.noise(o, 0, .75, .9, 1200, 8000, .02, 2.6); for (let k = 0; k < 9; k++) D.modes(o, .12 + k * .075, [[190 + k * 6, .02, .16], [560, .01, .08]]); D.modes(o, .86, [[74, .07, 1.2], [168, .04, .7], [340 + i * 40, .025, .4], [1240, .02, .22], [2310, .012, .14]]); D.noise(o, .86, .08, 1.1, 100, 2200, .001, 5); return D.norm(o, .85); }, .22],
  beep: [1, () => { const o = D.buf(.2), sr = D.sr; for (let i = 0; i < o.length; i++) { const t = i / sr; o[i] = (Math.sin(TAU * 2093 * t) + .22 * Math.sin(TAU * 4186 * t) + .1 * Math.sin(TAU * 6279 * t)) * Math.min(1, t * 400, Math.max(0, (.13 - t) * 300)); } return D.norm(o, .5); }, .15],
  thud: [2, (i) => { const o = D.buf(.8); D.modes(o, 0, [[62 + i * 8, .09, 1.5], [118, .05, .9], [260, .025, .4]], 1, .6); D.noise(o, 0, .10, 1.4, 80, 1400, .001, 4); D.noise(o, .05, .22, .5, 300, 3000, .03, 3); D.modes(o, .11, [[410, .02, .3], [880, .012, .2]]); return D.norm(o, .95); }, .2],
  bump: [3, (i) => { const o = D.buf(.7); D.modes(o, 0, [[54 + i * 6, .08, 1.4], [128, .04, .8], [310, .03, .3]], 1, .5); D.noise(o, 0, .06, 1, 80, 1100, .001, 5); for (let k = 0; k < 7; k++) D.modes(o, .03 + Math.random() * .28, [[900 + Math.random() * 2600, .012, .22 * (1 - k / 9)]]); return D.norm(o, .85); }, .15],
  creak: [2, (i) => { const L = .7, o = D.buf(L), r = D.buf(L); let ph = 0; for (let k = 0; k < r.length; k++) { const t = k / D.sr; ph += (46 + 60 * Math.sin(t * (5 + i)) + 24 * t) / D.sr; if (ph > 1) { ph -= 1; r[k] = 1.5; } } D.mix(o, D.bp(r, (t) => 520 + 380 * Math.sin(t * 4 + i), 9), 1); D.mix(o, D.bp(r, 1450, 8), .5); return D.norm(o, .55); }, .12],
  snap: [2, (i) => { const o = D.buf(.6); D.noise(o, 0, .02, 2, 900, 12000, .0003, 5); D.modes(o, 0, [[430 + i * 60, .03, 1], [1130, .015, .7], [2700, .008, .4]], 1, .7); D.modes(o, .16, [[1700, .05, .28], [2950, .04, .2], [4300, .02, .12]]); return D.norm(o, .9); }, .2],
  marimba: [1, () => { const o = D.buf(.6); mallet(o, 0, 1046.5, 1, 0); return D.norm(o, .7); }, .2],
  gong: [1, () => { const o = D.buf(1.4); mallet(o, 0, 659.25, 1, 1); D.modes(o, 0, [[659.25, .4, .6]]); return D.norm(o, .7); }, .25],
  coin: [3, (i) => { const o = D.buf(.7), f = [2480, 2790, 3130][i]; D.modes(o, 0, [[f, .11, 1], [f * 1.009, .09, .5], [f * 1.57, .08, .6], [f * 2.31, .05, .4]]); D.noise(o, 0, .003, .8, 3000, 14000); return D.norm(o, .55); }, .2],
  click: [3, (i) => { const o = D.buf(.09); D.modes(o, 0, [[1250 + i * 160, .008, 1], [2600, .004, .4], [620, .01, .5]]); return D.norm(o, .55); }, .08],
  // a face sliding down the windscreen
  squeak: [2, (i) => { const L = 1.0, o = D.buf(L), sr = D.sr; let ph = 0, j = 0; for (let k = 0; k < o.length; k++) { const t = k / sr; if (!(k & 31)) j = j * .8 + (Math.random() - .5) * .06; const f = seg([[0, 1500], [.3, 980 - i * 90], [.55, 1720], [1, 700]])(t); ph += TAU * f * (1 + j) / sr; o[k] = (Math.sin(ph) + .5 * Math.sin(2 * ph) + .3 * Math.sin(3 * ph)) * (.35 + .65 * Math.pow(Math.abs(Math.sin(t * TAU * 11)), .5)) * Math.min(1, t * 20, (L - t) * 8); } return D.norm(D.bp(o, 1500, 1.2), .5); }, .15],
  cart: [2, (i) => { const o = D.buf(.8); for (let k = 0; k < 13; k++) { const t = k * .056 + Math.random() * .012; D.modes(o, t, [[230 + Math.random() * 60, .012, .7], [980 + i * 120, .006, .4], [2400, .004, .2]]); D.noise(o, t, .014, .4, 400, 5000, .0005, 5); } return D.norm(o, .55); }, .1],
  horn: [1, () => { const L = .62, o = D.buf(L), sr = D.sr; [311, 392, 466].forEach((f, q) => { let ph = Math.random(); for (let i = 0; i < o.length; i++) { const t = i / sr, e = Math.min(1, t * 40, (L - t) * 18); ph += f * (1 - .03 * Math.exp(-t * 30)) / sr; const x = ph - Math.floor(ph); o[i] += Math.tanh((x < .42 ? 1 : -.7) * 1.5 + Math.sin(TAU * x) * .6) * e * [.5, .45, .3][q]; } }); return D.norm(D.bp(o, 900, .8), .8); }, .4],
  saz: [1, () => D.norm(saz(220, 1.5), .8), .22],
  darbuka: [2, (i) => { const o = D.buf(.4); if (i) { D.modes(o, 0, [[720, .02, .8], [1480, .014, .6], [2900, .008, .4]]); D.noise(o, 0, .03, .7, 1500, 9000, .0005, 5); } else { D.modes(o, 0, [[96, .11, 1.4], [188, .05, .4]], 1, .5); D.noise(o, 0, .012, .5, 200, 2000); } return D.norm(o, .8); }, .15],
};
const Snd = {
  get ac() { return Synth.ctx; }, eng: null, amb: 1, rpm: .8,
  init() {
    const first = !Synth.ctx; if (!first) { Synth.resume(); return; }
    if (!Synth.init(BUS_SOUNDS, { first: ['click', 'engine', 'road', 'beep', 'door', 'squeal', 'gong', 'air', 'bump', 'thud'], lib: { saz, loopIt }, room: { size: .55, bright: .55, wet: .8 } })) return;
    Synth.sfx.gain.value = SAVE.sfx ? 1 : 0; this.startEngine(); setInterval(() => this.music(), 110);
  },
  setMuted(m) { SAVE.sfx = !m; save(); if (this.ac) { Synth.sfx.gain.setTargetAtTime(m ? 0 : 1, this.ac.currentTime, .05); Synth.mus.gain.setTargetAtTime(m ? 0 : 1, this.ac.currentTime, .05); } if (m) Voice.stop(); },
  ok() { return this.ac && SAVE.sfx; },
  p(n, o) { return Synth.play(n, o); },
  startEngine() { if (this.eng) return; const e = Synth.play('engine', { vol: 0, loop: true, exact: true, send: 0, lp: 900 }), r = Synth.play('road', { vol: 0, loop: true, exact: true, send: 0 }), c = Synth.play('crowd', { vol: 0, loop: true, exact: true, send: .2 }); if (e && r && c) this.eng = { e, r, c, gear: 0 }; else { [e, r, c].forEach(s => { try { s && s.stop(); } catch (x) {} }); setTimeout(() => this.startEngine(), 350); } },
  /** speed 0..1; four gears, the revs drop at every change. */
  engine(speed, on) {
    const g = this.eng; if (!g) return; const t = this.ac.currentTime; if (t - (g.lt || 0) < .08) return; g.lt = t;
    const gs = [0, .28, .55, .8, 1.01]; let gi = 0; while (gi < 3 && speed > gs[gi + 1]) gi++; if (gi > g.gear) this.shift(); g.gear = gi;
    const rpm = (speed - gs[gi]) / (gs[gi + 1] - gs[gi]); g.e.playbackRate.setTargetAtTime(.86 + rpm * .95 + gi * .08, t, .12); if (g.e.filter) g.e.filter.frequency.setTargetAtTime(650 + rpm * 1500, t, .12);
    const menu = G.state === 'menu' ? .45 : 1; g.e.gain.gain.setTargetAtTime(on ? (.24 + rpm * .10) * menu : 0, t, .2); g.r.gain.gain.setTargetAtTime(on ? (.04 + speed * .26) * menu : 0, t, .25); g.r.playbackRate.setTargetAtTime(.7 + speed * .6, t, .3); g.c.gain.gain.setTargetAtTime(on ? .13 * menu : 0, t, .6);
  },
  /** Quiet bağlama tune in the menu only: hicaz over a slow darbuka. */
  music() {
    if (!this.ok() || this.ac.state !== 'running' || document.hidden) return; const now = this.ac.currentTime, st = .27; if (!this.nx || this.nx < now - .5) { this.nx = now + .2; } if (G.state !== 'menu') { this.nx = now + .3; this.bt = 0; return; }
    const M = [0, null, 1, 4, 5, null, 4, 1, 4, null, 1, 0, 1, null, 0, -2, 0, null, 5, 7, 8, null, 7, 5, 4, 5, 4, 1, 0, null, null, null], DK = [0, null, 1, 1, 0, null, 1, null];
    while (this.nx < now + .35) { const b = this.bt = (this.bt || 0), m = M[b % 32], at = this.nx - now, k = DK[b % 8]; if (m != null) this.p('saz', { rate: Math.pow(2, m / 12), exact: true, vol: .15, delay: at, dest: Synth.mus, send: .2 }); if (k != null) this.p('darbuka', { i: k, vol: .09, delay: at, dest: Synth.mus, send: .1 }); this.bt++; this.nx += st; }
  },
  shift() { this.p('air', { vol: .10, rate: 1.4 }); },
  squeal(d) { this.p('squeal', { i: d > .7 ? 0 : 1, vol: .42 }); this.p('air', { vol: .22, delay: d * .9 }); },
  door() { this.p('door', { vol: .55 }); }, hiss() { this.p('air', { vol: .3 }); },
  akbil(n) { for (let i = 0; i < (n || 1); i++) this.p('beep', { vol: .30, delay: i * .24, exact: true }); },
  thud() { this.p('thud', { vol: .95 }); this.p('cart', { vol: .2, delay: .1 }); }, bump() { this.p('bump', { vol: .85 }); }, creak() { this.p('creak', { vol: .5 }); this.p('creak', { vol: .4, delay: .5 }); }, snap() { this.p('snap', { vol: .8 }); },
  ring() { [0, 4, 7, 12, 7, 4, 0, 7].forEach((n, i) => this.p('marimba', { rate: Math.pow(2, n / 12), exact: true, vol: .3, delay: i * .11 })); },
  warn() { this.p('gong', { vol: .34, exact: true, rate: 1 }); this.p('gong', { vol: .34, exact: true, rate: .794, delay: .19 }); },
  perfect(n) { const b = Math.min(n, 12); [0, 4, 7].forEach((m, i) => this.p('saz', { rate: Math.pow(2, (m + b + 12) / 12), exact: true, vol: .3, delay: i * .07 })); },
  coin() { this.p('coin', { vol: .45 }); this.p('coin', { vol: .3, delay: .07 }); }, pop() { this.p('click', { vol: .55 }); }, squeak() { this.p('squeak', { vol: .5 }); }, cart() { this.p('cart', { vol: .5 }); }, horn() { this.p('horn', { vol: .45 }); },
  fanfare() { [0, 1, 4, 5, 7, 8, 12].forEach((n, i) => this.p('saz', { rate: Math.pow(2, n / 12), exact: true, vol: .4, delay: i * .10 })); [0, 4, 7, 12].forEach(n => this.p('saz', { rate: Math.pow(2, n / 12), exact: true, vol: .3, delay: .78 })); [[0, 0], [.2, 1], [.4, 1], [.6, 0], [.78, 0]].forEach(([d, i]) => this.p('darbuka', { i, vol: .4, delay: d })); },
};

// ---- voices: Android TextToSpeech through the bridge, or the browser's speechSynthesis ----
// who: 0 driver (deep), 1 teyze (high, fast), 2 passenger, 3 announcer
const Voice = {
  last: 0, trVoice: null,
  P: [[0.55, 0.95], [1.55, 1.22], [1.0, 1.05], [0.9, 0.98]],
  init() {
    if (AND || !window.speechSynthesis) return;
    const pickV = () => {
      const vs = speechSynthesis.getVoices().filter(v => /^tr/i.test(v.lang));
      this.trVoice = vs.find(v => /natural|online|google/i.test(v.name)) || vs[0] || null;
    };
    pickV();
    speechSynthesis.onvoiceschanged = pickV;
  },
  say(text, who, force) {
    if (!SAVE.voice || !SAVE.sfx) return;
    const now = performance.now();
    if (!force && now - this.last < 2600) return;
    this.last = now;
    const p = this.P[who || 0];
    try {
      if (AND && AND.speak) { AND.speak(text, who || 0); return; }
      if (!window.speechSynthesis) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'tr-TR';
      if (this.trVoice) u.voice = this.trVoice;
      u.pitch = p[0]; u.rate = p[1]; u.volume = 1;
      speechSynthesis.speak(u);
    } catch (e) {}
  },
  stop() { try { if (AND && AND.stopSpeech) AND.stopSpeech(); else if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} }
};
Voice.init();
