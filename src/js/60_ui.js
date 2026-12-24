// ===================== UI: menus, HUD, input =====================
const UI = {
  screens: ['menu', 'routes', 'settings', 'intro', 'pause', 'over', 'done'],
  pending: null, // route waiting on the intro card
  show(id) {
    this.screens.forEach(s => $('#' + s).classList.toggle('hidden', s !== id));
    // banner only on menu-type screens, never over gameplay
    this.ads(); setBanner(!NoAds.owned() && (id === 'menu' || id === 'routes' || id === 'settings' || id === 'over' || id === 'done'));
  },
  ads() { const own = NoAds.owned(); $('#bNoAds').textContent = NoAds.label(); $('#bNoAds').classList.toggle('hidden', own); $('#sNoAds').textContent = own ? NoAds.short() : NoAds.label(); },
  hud(on) {
    $('#hud').classList.toggle('hidden', !on);
    $('#ctrl').classList.toggle('hidden', !on);
    if (on) this.show(null);
  },
  refreshMenu() {
    const next = Math.min(SAVE.unlocked, ROUTES.length) - 1;
    const r = ROUTES[next];
    $('#startSub').textContent = 'Hat ' + r.code + ' · ' + r.name;
    $('#endlessSub').textContent = 'Rekor: ' + SAVE.endlessBest + ' puan';
    $('#hBest').textContent = SAVE.best;
    this.syncMute();
  },
  syncMute() {
    const ic = SAVE.sfx ? '🔊' : '🔇';
    $('#bMute').textContent = ic + ' Ses';
    $('#bMute2').textContent = ic;
  },
  buildRoutes() {
    const list = $('#routeList');
    list.innerHTML = '';
    ROUTES.forEach((r, i) => {
      const d = document.createElement('button');
      const lock = i >= SAVE.unlocked;
      const st = SAVE.stars[i] || 0;
      d.className = 'route' + (lock ? ' lock' : '');
      d.innerHTML = '<span class="code">' + r.code + '</span><div class="nm">' + r.name + '</div><div class="meta">' + r.stops + ' durak · ' + '🔥'.repeat(1 + Math.round(r.ag * 4)) + '</div><div class="stars">' + '★'.repeat(st) + '<span style="color:#d8cfe0">' + '★'.repeat(3 - st) + '</span></div>';
      d.onclick = () => { if (lock) { toast('Önce önceki hattı bitir!'); return; } this.intro(r, false); };
      list.appendChild(d);
    });
  },
  intro(route, endless) {
    Snd.init();
    this.pending = { route, endless };
    $('#iCode').textContent = route.code;
    $('#iName').textContent = route.name;
    $('#iDesc').innerHTML = route.from + ' ▸ ' + route.to + (endless ? '' : ' · <b>' + route.stops + ' durak</b>') + '<br>' + route.desc;
    $('#iTips').innerHTML = route.tips.map(t => '💡 ' + t).join('<br>') + (AND ? '' : '<br>⌨️ <span class="kbd">←</span><span class="kbd">→</span> denge · <span class="kbd">Boşluk</span> sıkı tutun · <span class="kbd">↑</span> otur');
    this.show('intro');
  },
  go() {
    const p = this.pending; if (!p) return;
    this.show(null);
    G.start(p.route, p.endless);
  },
  quitToMenu() {
    G.state = 'menu'; G.events = []; G.band = null; G.splat = null; G.walkers = []; Scene.roll = 0;
    Player.reset(); G.setupScene(ROUTES[0]); Scene.tod = 'morning';
    this.hud(false); this.refreshMenu(); this.show('menu');
    Voice.stop();
  },
  // interstitial (frequency-capped natively) before leaving a result screen
  afterAd(fn) {
    if (!AND || NoAds.owned()) { fn(); return; }
    let called = false;
    const once = () => { if (!called) { called = true; fn(); } };
    window.__onLevelEndDone = once;
    try { AND.levelEnd(SAVE.played); } catch (e) { once(); }
    setTimeout(once, 8000);
  },
  record() {
    const s = Math.round(G.score);
    let isNew = false;
    if (s > SAVE.best) { SAVE.best = s; isNew = true; }
    if (G.endless && s > SAVE.endlessBest) SAVE.endlessBest = s;
    save();
    return isNew;
  },
  showOver() {
    const isNew = this.record();
    const cause = G.deathCause in DEATHS ? G.deathCause : 'none';
    $('#oTitle').textContent = pick(['YERE YAPIŞTIN!', 'GÜM!', 'YOLCU DÜŞTÜ!', 'PAT DİYE!']);
    $('#oReason').textContent = pick(DEATHS[cause]);
    $('#oQuip').textContent = pick(QUIPS);
    $('#oStops').textContent = G.stop + (G.endless ? '' : '/' + G.route.stops);
    $('#oScore').textContent = Math.round(G.score);
    $('#oBest').textContent = SAVE.best;
    $('#oNew').classList.toggle('hidden', !isNew);
    const own = NoAds.owned(), canRevive = !G.revived && (!AND || own || (AND.rewardedReady && AND.rewardedReady()));
    $('#bRevive').classList.toggle('hidden', !canRevive); $('#bRevive').firstChild.nodeValue = own ? '💪 Kalk, devam et!' : '📺 Reklam izle, kalk devam et!';
    this.show('over');
  },
  showDone() {
    const isNew = this.record();
    const s = G.lastStars;
    $('#dStars').innerHTML = '★'.repeat(s) + '<span class="off">' + '★'.repeat(3 - s) + '</span>';
    $('#dLine').textContent = ['Ayakta kaldın ama bacakların titriyor.', 'Fena değil! Teyzeler seni konuşuyor.', 'Efsane! Kaptan bile ayakta alkışladı.'][s - 1];
    $('#dPerf').textContent = Math.floor(G.perfects) + '/' + G.evCount;
    $('#dScore').textContent = Math.round(G.score);
    $('#dBest').textContent = SAVE.best;
    $('#dNew').classList.toggle('hidden', !isNew);
    const hasNext = G.ri >= 0 && G.ri < ROUTES.length - 1;
    $('#bNext').textContent = hasNext ? 'SIRADAKİ HAT ▶' : '♾️ SONSUZ SEFER';
    this.show('done');
  },
  pause() {
    if (G.state !== 'play') return;
    G.state = 'pause'; this.prevHud = true;
    $('#ctrl').classList.add('hidden');
    this.show('pause');
    Voice.stop();
  },
  resume() {
    if (G.state !== 'pause') return;
    this.show(null); $('#ctrl').classList.remove('hidden');
    G.state = 'play'; lastT = performance.now();
  },

  ledW: 0,
  tick(dt) {
    if (G.state === 'play') {
      $('#hScore').textContent = Math.round(G.score);
      $('#hStop').textContent = G.stop + (G.endless ? '' : '/' + G.route.stops);
      $('#combo').textContent = G.combo > 1 ? '🔥 KOMBO x' + G.combo : '';
      const n = clamp(Player.th / PHYS.FALL, -1, 1);
      $('#balN').style.left = (50 + n * 50) + '%';
      const g = $('#grip');
      g.style.setProperty('--s', Math.round(Player.stam * 100) + '%');
      g.classList.toggle('on', Player.grip);
      g.classList.toggle('tired', Player.tired);
      g.classList.toggle('low', Player.stam < 0.3);
      $('#bL').classList.toggle('on', Input.left || (Input.axis !== null && Input.axis < -0.2));
      $('#bR').classList.toggle('on', Input.right || (Input.axis !== null && Input.axis > 0.2));
      // scrolling LED text
      const el = $('#ledText');
      if (!this.ledW) this.ledW = el.offsetWidth || 400;
      G.ledX -= 0;
      const w = el.parentNode.offsetWidth;
      this.ledPos = (this.ledPos === undefined ? 8 : this.ledPos) - dt * 60;
      if (this.ledPos < -el.offsetWidth) this.ledPos = w;
      el.style.left = this.ledPos + 'px';
    }
  }
};

// ---------- buttons ----------
function on(id, fn) { $(id).addEventListener('click', e => { Snd.init(); Snd.pop(); fn(e); }); }
on('#bStart', () => UI.intro(ROUTES[Math.min(SAVE.unlocked, ROUTES.length) - 1], false));
NoAds.setLang(() => 'tr'); NoAds.onChange(own => { UI.ads(); if (own) setBanner(false); });
on('#bNoAds', () => NoAds.open()); on('#sNoAds', () => NoAds.open());
on('#bRoutes', () => { UI.buildRoutes(); UI.show('routes'); });
on('#bRoutesBack', () => UI.show('menu'));
on('#bEndless', () => UI.intro(ENDLESS, true));
on('#bSettings', () => { syncToggles(); UI.show('settings'); });
on('#bSetBack', () => UI.show(G.state === 'pause' ? 'pause' : 'menu'));
on('#bMute', () => { Snd.setMuted(SAVE.sfx); UI.syncMute(); });
on('#bMute2', () => { Snd.setMuted(SAVE.sfx); UI.syncMute(); });
on('#bGo', () => UI.go());
on('#bPause', () => UI.pause());
on('#bResume', () => UI.resume());
on('#bRestart', () => { UI.show(null); G.start(G.route, G.endless); });
on('#bQuit', () => UI.quitToMenu());
on('#bAgain', () => UI.afterAd(() => { UI.show(null); G.start(G.route, G.endless); }));
on('#bOverMenu', () => UI.afterAd(() => UI.quitToMenu()));
on('#bDoneAgain', () => UI.afterAd(() => { UI.show(null); G.start(G.route, false); }));
on('#bDoneMenu', () => UI.afterAd(() => UI.quitToMenu()));
on('#bNext', () => UI.afterAd(() => {
  const hasNext = G.ri >= 0 && G.ri < ROUTES.length - 1;
  UI.intro(hasNext ? ROUTES[G.ri + 1] : ENDLESS, !hasNext);
}));
on('#bRevive', () => {
  if (!AND || NoAds.owned()) { G.revive(); return; } // browser: free revive for testing
  window.__onReward = ok => { if (ok) G.revive(); else toast('Reklam bitmeden kapandı.'); };
  AND.showRewarded();
});
on('#bPrivacy', () => { try { AND.showPrivacy(); } catch (e) {} });

function syncToggles() {
  document.querySelectorAll('.tog').forEach(t => t.classList.toggle('on', !!SAVE[t.dataset.k]));
  $('#bPrivacy').classList.toggle('hidden', !(AND && AND.privacyRequired && AND.privacyRequired()));
}
document.querySelectorAll('.tog').forEach(t => t.addEventListener('click', () => {
  const k = t.dataset.k;
  if (k === 'sfx') { Snd.init(); Snd.setMuted(SAVE.sfx); UI.syncMute(); }
  else { SAVE[k] = !SAVE[k]; save(); }
  if (k === 'tilt' && SAVE.tilt) askTilt();
  if (k === 'voice' && SAVE.voice) Voice.say('Arkaya doğru ilerleyelim!', 0, true);
  syncToggles();
}));

// ---------- controls ----------
function hold(id, key) {
  const el = $(id);
  const down = e => { e.preventDefault(); Snd.init(); Input[key] = true; el.setPointerCapture && el.setPointerCapture(e.pointerId); };
  const up = e => { e.preventDefault(); Input[key] = false; };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('lostpointercapture', up);
}
hold('#bL', 'left'); hold('#bR', 'right'); hold('#grip', 'grip');

// touching/dragging the scene: touch = hold left/right half; mouse = drag
const drag = { id: null, x0: 0, mouse: false };
cv.addEventListener('pointerdown', e => {
  Snd.init();
  if (G.state !== 'play') return;
  // tap on a free seat?
  if (G.seatOffer) {
    const sx = e.clientX / SCALE, sy = e.clientY / SCALE - OY;
    const s = G.seatOffer.seat;
    if (Math.abs(sx - s.x) < 110 && sy > Y.seatT - 120 && sy < Y.seatB + 40) { G.takeSeat(); return; }
  }
  drag.id = e.pointerId; drag.x0 = e.clientX; drag.mouse = e.pointerType === 'mouse';
  if (!drag.mouse) Input.axis = e.clientX < innerWidth / 2 ? -1 : 1;
  else Input.axis = 0;
});
window.addEventListener('pointermove', e => {
  if (e.pointerId !== drag.id) return;
  if (drag.mouse) Input.axis = clamp((e.clientX - drag.x0) / 120, -1, 1);
  else Input.axis = e.clientX < innerWidth / 2 ? -1 : 1;
});
const endDrag = e => { if (e.pointerId === drag.id) { drag.id = null; Input.axis = null; } };
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);

window.addEventListener('keydown', e => {
  const k = e.key;
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') Input.left = true;
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') Input.right = true;
  else if (k === ' ' || k === 'Shift') { Input.grip = true; e.preventDefault(); }
  else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === 'Enter') { if (G.state === 'play') G.takeSeat(); }
  else if (k === 'p' || k === 'P' || k === 'Escape') { if (G.state === 'play') UI.pause(); else if (G.state === 'pause') UI.resume(); }
  else return;
  Snd.init();
});
window.addEventListener('keyup', e => {
  const k = e.key;
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') Input.left = false;
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') Input.right = false;
  else if (k === ' ' || k === 'Shift') Input.grip = false;
});
window.addEventListener('blur', () => { Input.left = Input.right = Input.grip = false; Input.axis = null; if (G.state === 'play') UI.pause(); });

// gyroscope / tilt
function askTilt() {
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) DeviceOrientationEvent.requestPermission().catch(() => {});
  } catch (e) {}
}
window.addEventListener('deviceorientation', e => {
  if (!SAVE.tilt || e.gamma === null) { Input.tiltAxis = null; return; }
  const portrait = innerHeight >= innerWidth;
  const v = portrait ? e.gamma : e.beta * (screen.orientation && screen.orientation.angle === 270 ? -1 : 1);
  Input.tiltAxis = clamp(v / 22, -1, 1);
});

// ---------- Android hooks ----------
window.__back = () => {
  if (NoAds.isOpen) { NoAds.close(); return true; }
  const vis = id => !$('#' + id).classList.contains('hidden');
  if (G.state === 'play') { UI.pause(); return true; }
  if (G.state === 'pause' && vis('pause')) { UI.resume(); return true; }
  if (vis('routes') || vis('settings') || vis('intro')) { UI.show(G.state === 'pause' ? 'pause' : 'menu'); return true; }
  if (vis('over') || vis('done')) { UI.quitToMenu(); return true; }
  return false;
};
window.__onPause = () => { if (G.state === 'play') UI.pause(); Synth.suspend(); Voice.stop(); };
window.__onResume = () => { Synth.resume(); lastT = performance.now(); };

// ---------- boot ----------
(async function boot() {
  await Img.load(ART);
  G.setupScene(ROUTES[0]); Player.reset(); Post.init(cv, BUSLENS);
  UI.refreshMenu(); UI.show('menu'); requestAnimationFrame(frame);
})();
