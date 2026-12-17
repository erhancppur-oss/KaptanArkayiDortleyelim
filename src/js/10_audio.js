// ===================== audio: Web Audio synth + Turkish voice lines =====================
const Snd = {
  ac: null, master: null, noise: null, eng: null,
  init() {
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ac = this.ac = new AC();
    const comp = ac.createDynamicsCompressor();
    comp.connect(ac.destination);
    this.master = ac.createGain();
    this.master.gain.value = SAVE.sfx ? 0.9 : 0;
    this.master.connect(comp);
    // 2 s of white noise, reused by every noisy sound
    const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    this.startEngine();
  },
  setMuted(m) {
    SAVE.sfx = !m; save();
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ac.currentTime, 0.05);
    if (m) Voice.stop();
  },
  get t() { return this.ac.currentTime; },
  ok() { return this.ac && SAVE.sfx; },

  // ---- engine: two detuned saws through a lowpass + a road rumble ----
  startEngine() {
    const ac = this.ac;
    const g = ac.createGain(); g.gain.value = 0;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320; lp.Q.value = 3;
    const o1 = ac.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 40;
    const o2 = ac.createOscillator(); o2.type = 'square'; o2.frequency.value = 80.7;
    const g2 = ac.createGain(); g2.gain.value = 0.35;
    o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(this.master);
    const rn = ac.createBufferSource(); rn.buffer = this.noise; rn.loop = true;
    const rlp = ac.createBiquadFilter(); rlp.type = 'lowpass'; rlp.frequency.value = 180;
    const rg = ac.createGain(); rg.gain.value = 0;
    rn.connect(rlp); rlp.connect(rg); rg.connect(this.master);
    o1.start(); o2.start(); rn.start();
    this.eng = { g, lp, o1, o2, rg, gear: 0 };
  },
  // speed 0..1, on: engine audible
  engine(speed, on) {
    if (!this.eng) return;
    const e = this.eng, t = this.ac.currentTime;
    if (t - (e.lastT || 0) < 0.08) return; // automation events pile up if set every sub-step
    e.lastT = t;
    const gears = [0, 0.28, 0.55, 0.8, 1.01];
    let gi = 0; while (gi < 3 && speed > gears[gi + 1]) gi++;
    if (gi > e.gear) this.shift();
    e.gear = gi;
    const rpm = (speed - gears[gi]) / (gears[gi + 1] - gears[gi]);
    const f = 34 + rpm * 42 + gi * 4;
    e.o1.frequency.setTargetAtTime(f, t, 0.08);
    e.o2.frequency.setTargetAtTime(f * 2.02, t, 0.08);
    e.lp.frequency.setTargetAtTime(220 + rpm * 380, t, 0.1);
    e.g.gain.setTargetAtTime(on ? 0.13 : 0, t, 0.2);
    e.rg.gain.setTargetAtTime(on ? 0.05 + speed * 0.12 : 0, t, 0.2);
  },
  shift() { this.hiss(0.18, 0.05, 4000); },

  env(node, t0, a, peak, dec) {
    node.gain.setValueAtTime(0.0001, t0);
    node.gain.exponentialRampToValueAtTime(peak, t0 + a);
    node.gain.exponentialRampToValueAtTime(0.0001, t0 + a + dec);
  },
  tone(type, f0, f1, dur, vol, delay) {
    if (!this.ok()) return;
    const ac = this.ac, t = ac.currentTime + (delay || 0);
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    o.connect(g); g.connect(this.master);
    this.env(g, t, 0.01, vol, dur);
    o.start(t); o.stop(t + dur + 0.05);
  },
  noiseBurst(dur, vol, type, freq, q, delay) {
    if (!this.ok()) return;
    const ac = this.ac, t = ac.currentTime + (delay || 0);
    const s = ac.createBufferSource(); s.buffer = this.noise;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q || 1;
    const g = ac.createGain();
    s.connect(f); f.connect(g); g.connect(this.master);
    this.env(g, t, 0.02, vol, dur);
    s.start(t, Math.random()); s.stop(t + dur + 0.1);
  },
  // brake squeal: two detuned triangles wobbling
  squeal(dur) {
    if (!this.ok()) return;
    const ac = this.ac, t = ac.currentTime;
    const g = ac.createGain();
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 4;
    g.connect(this.master); bp.connect(g);
    const lfo = ac.createOscillator(), lg = ac.createGain();
    lfo.frequency.value = 23; lg.gain.value = 60; lfo.connect(lg);
    [2350, 2510, 3120].forEach((f, i) => {
      const o = ac.createOscillator(); o.type = i === 2 ? 'sine' : 'triangle'; o.frequency.value = f;
      lg.connect(o.frequency);
      o.frequency.linearRampToValueAtTime(f * 0.92, t + dur);
      o.connect(bp); o.start(t); o.stop(t + dur + 0.1);
    });
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.05);
    g.gain.setValueAtTime(0.2, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    lfo.start(t); lfo.stop(t + dur + 0.1);
    this.noiseBurst(dur * 0.9, 0.08, 'highpass', 3000, 0.7);
  },
  hiss(dur, vol, freq) { this.noiseBurst(dur || 1.1, vol || 0.25, 'highpass', freq || 2600, 0.8); },
  door() { this.hiss(1.2, 0.3, 2200); this.tone('square', 220, 200, 0.12, 0.05, 0.9); },
  akbil(n) { for (let i = 0; i < (n || 1); i++) this.tone('sine', 1046, 1046, 0.16, 0.22, i * 0.24); },
  thud() { this.tone('sine', 140, 38, 0.45, 0.7); this.noiseBurst(0.25, 0.35, 'lowpass', 500, 1); this.tone('triangle', 520, 1400, 0.25, 0.12, 0.12); },
  bump() { this.tone('sine', 90, 45, 0.25, 0.6); this.noiseBurst(0.15, 0.25, 'lowpass', 300, 1); this.tone('square', 300, 280, 0.06, 0.05, 0.05); },
  creak() { this.tone('sawtooth', 160, 120, 0.35, 0.08); this.tone('sawtooth', 210, 150, 0.3, 0.06, 0.32); },
  snap() { this.noiseBurst(0.12, 0.5, 'highpass', 1500, 1); this.tone('square', 900, 200, 0.15, 0.12); },
  ring() { for (let i = 0; i < 4; i++) { this.tone('sine', 1318, 1318, 0.08, 0.12, i * 0.1); this.tone('sine', 1568, 1568, 0.08, 0.1, i * 0.1 + 0.05); } },
  warn() { this.tone('square', 880, 880, 0.08, 0.07); this.tone('square', 660, 660, 0.1, 0.07, 0.1); },
  perfect(n) { const b = 660 * Math.pow(1.06, Math.min(n, 12)); [1, 1.25, 1.5].forEach((m, i) => this.tone('triangle', b * m, b * m, 0.12, 0.1, i * 0.06)); },
  coin() { this.tone('square', 988, 988, 0.06, 0.06); this.tone('square', 1318, 1318, 0.14, 0.06, 0.06); },
  pop() { this.tone('sine', 500, 900, 0.08, 0.15); },
  squeak() { this.tone('sine', 1700, 900, 0.5, 0.08); this.tone('sine', 1500, 2100, 0.35, 0.06, 0.45); },
  cart() { for (let i = 0; i < 3; i++) this.tone('sawtooth', 700 + i * 40, 650, 0.07, 0.03, i * 0.16); },
  horn() { this.tone('sawtooth', 330, 330, 0.35, 0.12); this.tone('sawtooth', 415, 415, 0.35, 0.1); },
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => this.tone('triangle', f, f, 0.22, 0.14, i * 0.12)); }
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
