/* توكتوك يصاحبي — محرك اللعبة */
(function () {
'use strict';

var cv = document.getElementById('cv');
var ctx = cv.getContext('2d');
var VW = 390, VH = 780, HOR = 250, DPR = 1, ROADHALF = 170;

var ZFAR = 130;
var PLAYER_HALF = 0.105;

var S = {
  mode: 'home', dist: 0, speed: 13, target: 13, score: 0, coins: 0, hearts: 3,
  best: 0, char: 0, level: 0, invuln: 0, boost: 0, combo: 0, comboT: 0,
  shake: 0, hornCd: 0, sound: true, t: 0, flip: 0, flipDur: 1.05
};

var P = { x: 0, tx: 0, tilt: 0, wobble: 0 };
var objs = [], props = [], parts = [], bubbles = [], propCursor = [0, 0];
var spawnZ = 60, nextLevel = 700;
var skyGrad = null, roadGrad = null, vignette = null;

/* ---------- utils ---------- */
function rnd(a, b) { return a + Math.random() * (b - a); }
function pick(a) { return a[(Math.random() * a.length) | 0]; }
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function lerp(a, b, t) { return a + (b - a) * t; }
function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
function load(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }

function proj(z) { return 1 / (1 + Math.max(z, -0.6) * 0.052); }
function sy(z) { return HOR + (VH - HOR) * proj(z); }
function sx(x, z) { return VW / 2 + x * ROADHALF * proj(z); }
function unit(z) { return ROADHALF * proj(z); }

/* ---------- audio ---------- */
var AC = null, noiseBuf = null;
function audio() {
  if (!S.sound) return null;
  if (!AC) {
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    AC = new C();
    var n = AC.sampleRate * 0.5, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    noiseBuf = b;
  }
  if (AC.state === 'suspended') AC.resume();
  return AC;
}
function tone(f1, f2, dur, type, vol) {
  var ac = audio(); if (!ac) return;
  var o = ac.createOscillator(), g = ac.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(f1, ac.currentTime);
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(40, f2), ac.currentTime + dur);
  g.gain.setValueAtTime(0.0001, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(vol || 0.18, ac.currentTime + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  o.connect(g); g.connect(ac.destination);
  o.start(); o.stop(ac.currentTime + dur + 0.02);
}
function noise(dur, f, q, vol) {
  var ac = audio(); if (!ac) return;
  var src = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = noiseBuf;
  bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q || 1;
  g.gain.setValueAtTime(vol || 0.2, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  src.connect(bp); bp.connect(g); g.connect(ac.destination);
  src.start(); src.stop(ac.currentTime + dur + 0.02);
}
function sfxHorn() { tone(430, 380, 0.26, 'square', 0.13); tone(560, 520, 0.26, 'sawtooth', 0.07); }
function sfxCoin() { tone(920, 1500, 0.1, 'sine', 0.14); }
function sfxCrash() { noise(0.3, 320, 0.7, 0.4); tone(150, 60, 0.22, 'sawtooth', 0.16); }
function sfxPass() { noise(0.22, 1400, 2.2, 0.12); }
function sfxBoost() { tone(300, 900, 0.32, 'triangle', 0.16); }
function sfxBread() { tone(600, 900, 0.14, 'sine', 0.14); setTimeout(function () { tone(900, 1200, 0.14, 'sine', 0.12); }, 90); }

/* ---------- screens ---------- */
var $ = function (id) { return document.getElementById(id); };
var elHome = $('home'), elHud = $('hud'), elOver = $('over'), elPause = $('pause'), elHelp = $('help');
var elScore = $('scoreVal'), elCoin = $('coinVal'), elHearts = $('heartsPill'), elSpeed = $('speedVal');
var elLevel = $('levelTag'), elCombo = $('combo'), elBanner = $('banner'), elBannerT = $('bannerText');

function show(el, on) { if (on) el.classList.remove('hidden'); else el.classList.add('hidden'); }

/* ---------- character picker ---------- */
var charEls = [];
function buildChars() {
  var wrap = $('chars');
  wrap.innerHTML = '';
  TUKS.forEach(function (t, i) {
    if (!t.player) return;
    var d = document.createElement('div');
    d.className = 'char' + (i === S.char ? ' on' : '');
    d.innerHTML = '<div class="face" style="background:linear-gradient(180deg,' + t.body + ',' + t.body2 + ')">' +
      '<div class="win" style="background:' + t.roof + '33"></div>' +
      '<div class="tire l"></div><div class="tire r"></div></div>' +
      '<div class="nm">' + t.name + '</div><div class="role">' + t.role + '</div>';
    d.addEventListener('click', function () {
      S.char = i;
      charEls.forEach(function (e) { e.classList.remove('on'); });
      d.classList.add('on');
      $('sloganText').textContent = PLAYER_SLOGAN;
      $('charLine').textContent = 'وشعار ' + t.name + ': ' + t.slogan;
      tone(520, 700, 0.08, 'sine', 0.08);
    });
    wrap.appendChild(d);
    charEls.push(d);
  });
  var first = TUKS[S.char] || TUKS[0];
  $('sloganText').textContent = PLAYER_SLOGAN;
  $('charLine').textContent = 'وشعار ' + first.name + ': ' + first.slogan;
}

/* ---------- sizing ---------- */
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  VW = window.innerWidth; VH = window.innerHeight;
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
  cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  HOR = Math.round(VH * 0.33);
  ROADHALF = VW * 0.455;
  skyGrad = null; roadGrad = null; vignette = null;
  makeGrads();
}
function makeGrads() {
  var st = STREETS[S.level % STREETS.length];
  skyGrad = ctx.createLinearGradient(0, 0, 0, HOR + 40);
  skyGrad.addColorStop(0, st.sky[0]);
  skyGrad.addColorStop(1, st.sky[1]);
  roadGrad = ctx.createLinearGradient(0, HOR, 0, VH);
  roadGrad.addColorStop(0, st.road);
  roadGrad.addColorStop(1, st.road2);
  vignette = ctx.createRadialGradient(VW / 2, VH * 0.55, VH * 0.25, VW / 2, VH * 0.55, VH * 0.85);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.42)');
}

/* ---------- game flow ---------- */
function resetGame() {
  S.dist = 0; S.speed = 13; S.target = 13; S.score = 0; S.coins = 0; S.hearts = 3;
  S.level = 0; S.invuln = 1.2; S.boost = 0; S.combo = 0; S.comboT = 0; S.shake = 0;
  S.hornCd = 0; S.t = 0; S.flip = 0; S.finishT = 0;
  P.x = 0; P.tx = 0; P.tilt = 0; P.wobble = 0;
  objs.length = 0; props.length = 0; parts.length = 0; bubbles.length = 0;
  propCursor = [0, 0]; spawnZ = 55; nextLevel = 700;
  makeGrads();
  buildProps(0, 0);
  // شارع مليان من أول لحظة
  var z0 = 26;
  while (z0 < ZFAR) { spawnOne(z0); z0 += rnd(9, 17); }
  elLevel.textContent = STREETS[0].name;
  syncHud(true);
}

function startGame() {
  resetGame();
  S.mode = 'play';
  show(elHome, false); show(elOver, false); show(elPause, false); show(elHelp, false);
  show(elHud, true);
  audio();
  banner(STREETS[0].name);
  last = 0; requestAnimationFrame(loop);
}

function gameOver() {
  S.mode = 'over';
  show(elHud, false);
  var best = Math.max(S.best, Math.floor(S.score));
  S.best = best; store('tuk.best', best);
  $('overScore').textContent = Math.floor(S.score);
  $('overCoins').textContent = S.coins;
  $('overBest').textContent = best;
  $('bestHome').textContent = best;
  $('overTitle').textContent = pick(['خلص البنزين', 'كده كفاية يا أسطى', 'التوكتوك طلب إجازة']);
  $('overLine').textContent = pick([
    'معلش يا معلم، الشوارع مش سايبة حد.',
    'المرة الجاية خد بالك من الميكروباص.',
    'حصل خير، العجلة لسه سليمة.',
    'ده كان مشوار محترم، بجد.'
  ]);
  show(elOver, true);
}

function tripDone() {
  S.mode = 'over';
  show(elHud, false);
  var best = Math.max(S.best, Math.floor(S.score));
  S.best = best; store('tuk.best', best);
  $('overScore').textContent = Math.floor(S.score);
  $('overCoins').textContent = S.coins;
  $('overBest').textContent = best;
  $('bestHome').textContent = best;
  $('overTitle').textContent = 'وصلنا الفقاعي';
  $('overLine').textContent = 'المشوار كامل من الفشن للفقاعي… أسطى بجد.';
  show(elOver, true);
}

function pauseGame() {
  if (S.mode !== 'play') return;
  S.mode = 'pause'; show(elPause, true);
}
function resumeGame() {
  if (S.mode !== 'pause') return;
  S.mode = 'play'; show(elPause, false); last = 0; requestAnimationFrame(loop);
}

function banner(txt) {
  elBannerT.textContent = txt;
  elBanner.classList.remove('hidden');
  elBanner.firstElementChild.style.animation = 'none';
  void elBanner.firstElementChild.offsetWidth;
  elBanner.firstElementChild.style.animation = '';
  clearTimeout(banner._t);
  banner._t = setTimeout(function () { elBanner.classList.add('hidden'); }, 1500);
}

function syncHud(full) {
  elScore.textContent = Math.floor(S.score);
  if (full) elCoin.textContent = S.coins;
  elHearts.textContent = new Array(Math.max(S.hearts, 0) + 1).join('❤') || '—';
  elSpeed.textContent = Math.round(S.speed * 3.6);
}

function floatText(txt, x, y, color) {
  bubbles.push({ txt: txt, x: x, y: y, t: 0, life: 1.5, color: color || '#fff' });
}

/* ---------- input ---------- */
var dragging = false, keyDir = 0;

function pointerX(e) {
  var cx = (e.touches ? e.touches[0].clientX : e.clientX);
  var f = (cx - VW / 2) / (ROADHALF * 0.86);
  P.tx = clamp(f, -0.78, 0.78);
}
cv.addEventListener('pointerdown', function (e) {
  if (S.mode !== 'play') return;
  dragging = true; pointerX(e);
});
cv.addEventListener('pointermove', function (e) {
  if (!dragging || S.mode !== 'play') return;
  pointerX(e);
});
window.addEventListener('pointerup', function () { dragging = false; });
window.addEventListener('pointercancel', function () { dragging = false; });

window.addEventListener('keydown', function (e) {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keyDir = -1;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keyDir = 1;
  if (e.key === ' ' && S.mode === 'play') { e.preventDefault(); honk(); }
  if (e.key === 'Escape' && S.mode === 'play') pauseGame();
});
window.addEventListener('keyup', function (e) {
  if (['ArrowLeft', 'ArrowRight', 'a', 'd', 'A', 'D'].indexOf(e.key) >= 0) keyDir = 0;
});

function honk() {
  if (S.mode !== 'play' || S.hornCd > 0) return;
  S.hornCd = 0.55;
  sfxHorn();
  var btn = $('hornBtn');
  btn.classList.add('ring');
  setTimeout(function () { btn.classList.remove('ring'); }, 120);
  var best = null;
  for (var i = 0; i < objs.length; i++) {
    var o = objs[i];
    if (o.type === 'tuk' && !o.done && o.z > 2 && o.z < 45) {
      if (!best || o.z < best.z) best = o;
    }
  }
  if (best) {
    var dir = best.x > 0 ? -1 : 1;
    best.swerveTo = clamp(best.x + dir * 0.55, -0.85, 0.85);
    best.swerve = 0.001;
    S.score += 12;
    floatText('وسّع يا أسطى!', sx(best.x, best.z), sy(best.z) - 30, '#ffe08a');
    if (best.tuk) shout(best.tuk);
  } else {
    S.score += 3;
  }
}

function shout(tuk) {
  var line = pick(RIVAL_QUIPS);
  bubbles.push({ txt: line, x: VW / 2, y: VH * 0.46, t: 0, life: 2.2, color: '#fff', name: tuk.name });
}

$('startBtn').addEventListener('click', startGame);
$('againBtn').addEventListener('click', startGame);
$('homeBtn').addEventListener('click', function () {
  S.mode = 'home'; show(elOver, false); show(elHud, false); show(elHome, true);
  $('bestHome').textContent = S.best;
});
$('resumeBtn').addEventListener('click', resumeGame);
$('quitBtn').addEventListener('click', function () {
  S.mode = 'home'; show(elPause, false); show(elHud, false); show(elHome, true);
});
$('pauseBtn').addEventListener('click', function () { if (S.mode === 'play') pauseGame(); else if (S.mode === 'pause') resumeGame(); });
$('hornBtn').addEventListener('pointerdown', function (e) { e.preventDefault(); honk(); });
$('helpBtn').addEventListener('click', function () { show(elHelp, true); });
$('helpClose').addEventListener('click', function () { show(elHelp, false); });
$('soundBtn').addEventListener('click', function () {
  S.sound = !S.sound;
  this.textContent = 'الصوت: ' + (S.sound ? 'شغال' : 'مقفول');
  if (S.sound) { audio(); tone(700, 900, 0.1, 'sine', 0.1); }
});
document.addEventListener('visibilitychange', function () { if (document.hidden) pauseGame(); });
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', function () { setTimeout(resize, 200); });

/* ---------- world building ---------- */
function buildProps() {
  var st = STREETS[S.level % STREETS.length];
  for (var side = 0; side < 2; side++) {
    var dir = side === 0 ? -1 : 1;
    var guard = 0;
    while (propCursor[side] < S.dist + ZFAR + 24 && guard++ < 40) {
      var lamp = Math.random() < 0.22;
      if (lamp) {
        props.push({ absZ: propCursor[side], side: dir, kind: 'lamp' });
        propCursor[side] += rnd(16, 26);
      } else {
        props.push({
          absZ: propCursor[side], side: dir, kind: 'bld',
          w: rnd(0.55, 1.15), h: rnd(1.0, 3.6),
          color: pick(st.wall), seed: Math.random() * 1000,
          shop: Math.random() < 0.5, sign: pick(SHOP_SIGNS)
        });
        propCursor[side] += rnd(6.5, 12);
      }
    }
  }
}

function activeTukIds() {
  var ids = {};
  for (var i = 0; i < objs.length; i++) if (objs[i].tuk) ids[objs[i].tuk.id] = 1;
  return ids;
}

function spawnOne(atZ) {
  var Z0 = atZ || ZFAR;
  var diff = clamp(S.dist / 3000, 0, 1);
  var r = Math.random();
  var lane = pick([-0.62, -0.32, 0, 0.32, 0.62]);

  if (r < 0.42) {
    // rival tuk-tuk with a slogan
    var ids = activeTukIds();
    var pool = TUKS.filter(function (t) {
      return !ids[t.id] && TUKS.indexOf(t) !== S.char;
    });
    if (pool.length) {
      var t = pick(pool);
      objs.push({ type: 'tuk', tuk: t, x: lane, z: Z0, w: 0.3, vs: rnd(5.5, 9), done: false });
      return;
    }
  }
  if (r < 0.38) { objs.push({ type: 'microbus', x: lane, z: Z0, w: 0.46, vs: rnd(4.5, 6.5), done: false }); return; }
  if (r < 0.47) { objs.push({ type: 'truck', x: lane, z: Z0, w: 0.5, vs: rnd(3, 4.5), done: false }); return; }
  if (r < 0.56) { objs.push({ type: 'caro', x: lane, z: Z0, w: 0.34, vs: rnd(1.5, 2.8), done: false }); return; }
  if (r < 0.63) { objs.push({ type: 'koshary', x: lane, z: Z0, w: 0.3, vs: 0, done: false }); return; }
  if (r < 0.74) { objs.push({ type: 'pothole', x: lane, z: Z0, w: 0.26, vs: 0, done: false, flat: true }); return; }
  if (r < 0.8) { objs.push({ type: 'trash', x: lane, z: Z0, w: 0.24, vs: 0, done: false, flat: true }); return; }
  if (r < 0.85) { objs.push({ type: 'cat', x: lane, z: Z0, w: 0.13, vs: -1.5, done: false, cat: true }); return; }
  // pickups
  var kind = Math.random() < 0.12 ? (Math.random() < 0.5 ? 'tea' : 'bread') : 'coin';
  var n = kind === 'coin' ? (Math.random() < 0.4 ? 3 : 1) : 1;
  for (var i = 0; i < n; i++) {
    objs.push({ type: 'pickup', kind: kind, x: clamp(lane + i * 0.16, -0.85, 0.85), z: Z0 + i * 2.2, w: 0.16, vs: 0, done: false });
  }
}

function addDust(x, y, n, col) {
  for (var i = 0; i < n; i++) {
    parts.push({ x: x + rnd(-6, 6), y: y, vx: rnd(-18, 18), vy: rnd(-30, -6), life: rnd(0.25, 0.6), t: 0, r: rnd(1.5, 4), col: col || 'rgba(200,190,170,' });
  }
}

/* ---------- collisions ---------- */
function hurt(o) {
  if (S.invuln > 0) return;
  S.hearts--;
  S.invuln = 1.4;
  S.shake = 12;
  S.flip = S.flipDur;
  S.speed = Math.max(7, S.speed * 0.5);
  S.combo = 0;
  sfxCrash();
  if (navigator.vibrate) { try { navigator.vibrate(60); } catch (e) {} }
  addDust(sx(P.x, 0), sy(0) - 20, 16, 'rgba(230,120,60,');
  floatText(pick(['آخ!', 'يا ساتر!', 'خد بالك يا معلم']), sx(P.x, 0), sy(0) - 70, '#ff8a7a');
  syncHud(true);
  if (S.hearts <= 0) gameOver();
}

function update(dt) {
  S.t += dt;
  S.target = 13 + Math.min(S.dist * 0.011, 17);
  if (S.boost > 0) { S.boost -= dt; S.target += 10; }
  S.speed = lerp(S.speed, S.target, 1 - Math.pow(0.0015, dt));
  S.dist += S.speed * dt;
  S.score += S.speed * dt * 0.7;
  if (S.invuln > 0) S.invuln -= dt;
  if (S.hornCd > 0) S.hornCd -= dt;
  if (S.comboT > 0) { S.comboT -= dt; if (S.comboT <= 0) { S.combo = 0; elCombo.classList.remove('show'); } }

  // محطات المشوار بالترتيب، وآخر محطة الفقاعي
  if (S.dist > nextLevel && S.level < STREETS.length - 1) {
    S.level++; nextLevel += 700;
    makeGrads();
    var nm = STREETS[S.level].name;
    banner(nm);
    elLevel.textContent = nm;
    if (S.level === STREETS.length - 1) S.finishT = 2.4;
  }
  if (S.finishT > 0) {
    S.finishT -= dt;
    if (S.finishT <= 0 && S.mode === 'play') tripDone();
  }

  // flip in progress: no steering, exaggerated physics
  if (S.flip > 0) {
    S.flip -= dt;
    P.x = clamp(P.x + (P.tx - P.x) * dt * 0.6, -0.82, 0.82);
    if (S.flip <= 0) {
      S.flip = 0;
      addDust(sx(P.x, 0), sy(0) - 8, 14, 'rgba(220,205,175,');
      S.shake = 6;
      noise(0.16, 260, 0.9, 0.2);
    }
  } else {
    if (keyDir) P.tx = clamp(P.tx + keyDir * dt * 1.7, -0.78, 0.78);
    var prev = P.x;
    P.x = lerp(P.x, P.tx, 1 - Math.pow(0.0002, dt));
    P.tilt = clamp((P.x - prev) * 26, -0.4, 0.4);
    if (Math.abs(P.tx - P.x) > 0.3 && S.speed > 21) {
      P.wobble = Math.min(0.16, P.wobble + dt * 0.9);
    }
    P.wobble *= Math.pow(0.35, dt);
  }

  // props
  for (var i = props.length - 1; i >= 0; i--) if (props[i].absZ < S.dist - 10) props.splice(i, 1);
  buildProps();

  // traffic spawn
  spawnZ -= S.speed * dt;
  if (spawnZ <= 0) {
    spawnOne();
    var diff = clamp(S.dist / 3000, 0, 1);
    spawnZ = rnd(7, 12) - diff * 3;
  }

  // objects
  for (var j = objs.length - 1; j >= 0; j--) {
    var o = objs[j];
    o.z -= (S.speed - (o.vs || 0)) * dt;
    if (o.swerve) {
      o.x = lerp(o.x, o.swerveTo, 1 - Math.pow(0.02, dt));
    }
    if (o.cat) {
      o.x += Math.sin(S.t * 6 + j) * dt * 0.35;
    }
    if (o.z < -6) { objs.splice(j, 1); continue; }
    if (o.done) continue;

    var gap = Math.abs(o.x - P.x);
    var lim = o.w / 2 + PLAYER_HALF;

    if (o.z < 1.1 && o.z > -1.1) {
      if (gap < lim) {
        o.done = true;
        if (o.type === 'pickup') {
          if (o.kind === 'coin') { S.coins++; S.score += 15; sfxCoin(); floatText('+15', sx(o.x, o.z), sy(o.z) - 24, '#ffe08a'); }
          else if (o.kind === 'tea') { S.boost = 2.2; S.invuln = Math.max(S.invuln, 1.2); sfxBoost(); floatText('شاي! دفعة', sx(o.x, o.z), sy(o.z) - 24, '#ffd166'); }
          else { S.hearts = Math.min(3, S.hearts + 1); sfxBread(); floatText('عيش! +قلب', sx(o.x, o.z), sy(o.z) - 24, '#a8e6a1'); }
          syncHud(true);
        } else if (o.flat) {
          if (o.type === 'pothole') { S.speed = Math.max(6, S.speed * 0.72); S.shake = 7; noise(0.18, 180, 0.8, 0.25); floatText('حفرة!', sx(o.x, o.z), sy(o.z) - 20, '#ffb3a0'); }
          else { S.speed = Math.max(6, S.speed * 0.86); noise(0.14, 240, 0.8, 0.2); addDust(sx(o.x, o.z), sy(o.z) - 8, 8); }
        } else {
          hurt(o);
        }
      } else if (gap < lim + 0.14) {
        o.done = true;
        if (o.type !== 'pickup' && !o.flat) {
          S.combo++;
          S.comboT = 2.4;
          var bonus = 20 + S.combo * 10;
          S.score += bonus;
          elCombo.textContent = 'جنبه أوي! +' + bonus;
          elCombo.classList.add('show');
          sfxPass();
          if (o.tuk) {
            bubbles.push({ txt: pick(RIVAL_QUIPS), x: VW / 2, y: VH * 0.42, t: 0, life: 2.4, color: '#fff', name: o.tuk.name });
            floatText('سرسجي!', sx(o.x, o.z), sy(o.z) - 40, '#9ee7ff');
          }
        }
      }
    }
    // passing a rival tuk-tuk: show its slogan once it is behind
    if (o.type === 'tuk' && !o.shouted && o.z < -1) {
      o.shouted = true;
      if (Math.random() < 0.5 && o.tuk) {
        bubbles.push({ txt: pick(PLAYER_QUIPS), x: VW / 2, y: VH * 0.34, t: 0, life: 2.2, color: '#d8ffe0', name: TUKS[S.char].name });
      }
    }
  }

  // particles
  for (var k = parts.length - 1; k >= 0; k--) {
    var p = parts[k];
    p.t += dt;
    if (p.t > p.life) { parts.splice(k, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 40 * dt;
  }
  // player dust
  if (Math.random() < 0.5) {
    addDust(sx(P.x, 0) + rnd(-16, 16), sy(0) - 6, 1);
  }

  // bubbles
  for (var b = bubbles.length - 1; b >= 0; b--) {
    var bb = bubbles[b];
    bb.t += dt;
    bb.y -= dt * 14;
    if (bb.t > bb.life) bubbles.splice(b, 1);
  }

  if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 30);
  syncHud(false);
  if (Math.floor(S.t * 10) % 3 === 0) syncHud(true);
}

/* ---------- main loop ---------- */
var last = 0;
function loop(ts) {
  if (S.mode !== 'play') return;
  var dt = last ? Math.min((ts - last) / 1000, 0.05) : 0.016;
  last = ts;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

/* ---------- boot ---------- */
function boot() {
  resize();
  S.best = parseInt(load('tuk.best', '0'), 10) || 0;
  $('bestHome').textContent = S.best;
  buildChars();
  S.mode = 'home';
  // idle scene behind the home screen
  resetGame();
  render();
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
}

/* =================== RENDER =================== */
function rr(c, x, y, w, h, r) {
  if (c.roundRect) { c.beginPath(); c.roundRect(x, y, w, h, r); return; }
  c.beginPath();
  c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
}
function fontFor(px, weight) { return (weight || 700) + ' ' + px.toFixed(1) + 'px "Segoe UI", Tahoma, Arial, sans-serif'; }

function drawSkyline(st) {
  var par = (S.dist * 1.6) % 260;
  ctx.save();
  ctx.globalAlpha = st.night ? 0.9 : 0.35;
  ctx.fillStyle = st.night ? '#0a2135' : '#ffffff';
  for (var i = -1; i < 9; i++) {
    var seed = i * 37 + Math.floor(S.dist / 260) * 11;
    var hgt = 26 + ((seed * 53) % 60);
    var wdt = 40 + ((seed * 29) % 46);
    var x = i * 62 - par + (seed % 17);
    ctx.fillRect(x, HOR - hgt, wdt, hgt + 4);
    if (i % 3 === 0) {
      ctx.fillRect(x + wdt * 0.45, HOR - hgt - 16, 6, 18);
      ctx.beginPath(); ctx.arc(x + wdt * 0.45 + 3, HOR - hgt - 18, 4, 0, 6.3); ctx.fill();
    }
  }
  ctx.restore();
}

function drawRoad(st) {
  // ground
  ctx.fillStyle = st.side;
  ctx.fillRect(0, HOR, VW, VH - HOR);

  // road surface
  ctx.beginPath();
  ctx.moveTo(sx(-1, ZFAR), sy(ZFAR));
  ctx.lineTo(sx(1, ZFAR), sy(ZFAR));
  ctx.lineTo(sx(1.02, 0), sy(0) + 4);
  ctx.lineTo(sx(-1.02, 0), sy(0) + 4);
  ctx.closePath();
  ctx.fillStyle = roadGrad;
  ctx.fill();

  // sidewalk edges
  ctx.fillStyle = st.night ? '#8d8b80' : '#d8cdb4';
  ctx.beginPath();
  ctx.moveTo(sx(-1, ZFAR), sy(ZFAR)); ctx.lineTo(sx(-1.24, ZFAR), sy(ZFAR));
  ctx.lineTo(sx(-1.24, 0), sy(0) + 4); ctx.lineTo(sx(-1.02, 0), sy(0) + 4); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(sx(1, ZFAR), sy(ZFAR)); ctx.lineTo(sx(1.24, ZFAR), sy(ZFAR));
  ctx.lineTo(sx(1.24, 0), sy(0) + 4); ctx.lineTo(sx(1.02, 0), sy(0) + 4); ctx.closePath(); ctx.fill();

  // curbs
  ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(sx(-1, ZFAR), sy(ZFAR)); ctx.lineTo(sx(-1.02, 0), sy(0) + 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx(1, ZFAR), sy(ZFAR)); ctx.lineTo(sx(1.02, 0), sy(0) + 4); ctx.stroke();

  // lane dashes
  var phase = S.dist % 9;
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  for (var lane = -1; lane <= 1; lane += 2) {
    var lx = lane / 3;
    for (var z = phase; z < ZFAR; z += 9) {
      var z2 = Math.min(z + 4.2, ZFAR);
      var a = sx(lx - 0.014, z), b = sx(lx + 0.014, z), c2 = sx(lx + 0.014, z2), d = sx(lx - 0.014, z2);
      ctx.beginPath();
      ctx.moveTo(a, sy(z)); ctx.lineTo(b, sy(z)); ctx.lineTo(c2, sy(z2)); ctx.lineTo(d, sy(z2));
      ctx.closePath(); ctx.fill();
    }
  }
}

function drawProps(st) {
  var list = props.slice().sort(function (a, b) { return (b.absZ - S.dist) - (a.absZ - S.dist); });
  for (var i = 0; i < list.length; i++) {
    var p = list[i], z = p.absZ - S.dist;
    if (z < -3 || z > ZFAR) continue;
    var u = unit(z), yb = sy(z);
    var edge = sx(p.side * 1.26, z);
    if (p.kind === 'lamp') {
      var lh = u * 1.5;
      ctx.strokeStyle = st.night ? '#3b3b3b' : '#6b6b6b';
      ctx.lineWidth = Math.max(1, u * 0.022);
      ctx.beginPath(); ctx.moveTo(edge, yb); ctx.lineTo(edge, yb - lh); ctx.stroke();
      var dir = -p.side;
      ctx.beginPath(); ctx.moveTo(edge, yb - lh); ctx.lineTo(edge + dir * u * 0.18, yb - lh); ctx.stroke();
      if (st.night) {
        ctx.fillStyle = 'rgba(255,225,140,.85)';
        ctx.beginPath(); ctx.arc(edge + dir * u * 0.18, yb - lh, Math.max(1.2, u * 0.03), 0, 6.3); ctx.fill();
        var g = ctx.createRadialGradient(edge + dir * u * 0.18, yb - lh, 0, edge + dir * u * 0.18, yb - lh, u * 0.5);
        g.addColorStop(0, 'rgba(255,220,130,.28)'); g.addColorStop(1, 'rgba(255,220,130,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(edge + dir * u * 0.18, yb - lh, u * 0.5, 0, 6.3); ctx.fill();
      }
      continue;
    }
    var w = p.w * u * 1.5, h = p.h * u * 1.35;
    var x0 = p.side < 0 ? edge - w : edge;
    ctx.fillStyle = p.color;
    ctx.fillRect(x0, yb - h, w, h);
    ctx.fillStyle = 'rgba(0,0,0,.12)';
    ctx.fillRect(x0, yb - h, w, Math.max(1, h * 0.035));
    // windows
    var cols = Math.max(1, Math.round(w / (u * 0.2))), rows = Math.max(1, Math.round(h / (u * 0.34)));
    var pad = w * 0.12;
    var ww = (w - pad * 2) / cols, wh = (h - pad * 2) / rows;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var lit = ((p.seed + r * 7 + c * 13) % 10) < (st.night ? 6 : 2);
        ctx.fillStyle = lit ? (st.night ? 'rgba(255,220,140,.9)' : 'rgba(90,120,140,.5)') : 'rgba(40,60,75,.35)';
        ctx.fillRect(x0 + pad + c * ww + ww * 0.18, yb - h + pad + r * wh + wh * 0.18, ww * 0.64, wh * 0.56);
      }
    }
    // roof details
    if (u > 26) {
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.fillRect(x0 + w * 0.15, yb - h - u * 0.1, u * 0.14, u * 0.1);
      ctx.beginPath(); ctx.arc(x0 + w * 0.65, yb - h - u * 0.04, u * 0.05, 0, 6.3); ctx.fill();
    }
    // shop sign
    if (p.shop && u > 30) {
      var sh = Math.max(6, u * 0.13);
      ctx.fillStyle = st.accent;
      ctx.fillRect(x0, yb - sh * 1.25, w, sh * 1.25);
      ctx.fillStyle = '#fff8e0';
      ctx.font = fontFor(sh * 0.62, 700);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(p.sign, x0 + w / 2, yb - sh * 0.62, w * 0.92);
    }
  }
}

function drawVehicle(o, z) {
  var u = unit(z), yb = sy(z), cx = sx(o.x, z);
  var w = o.w * u * 1.45, h = (TRAFFIC[o.type] ? TRAFFIC[o.type].tall : 1.2) * u * 0.95;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.28)';
  ctx.beginPath(); ctx.ellipse(cx, yb, w * 0.55, w * 0.16, 0, 0, 6.3); ctx.fill();

  if (o.type === 'microbus') {
    ctx.fillStyle = '#efe9da';
    rr(ctx, cx - w / 2, yb - h, w, h, Math.min(6, w * 0.1)); ctx.fill();
    ctx.fillStyle = '#2b3a45';
    rr(ctx, cx - w * 0.4, yb - h * 0.86, w * 0.8, h * 0.34, 3); ctx.fill();
    ctx.fillStyle = '#d1462f';
    ctx.fillRect(cx - w / 2, yb - h * 0.4, w, Math.max(1.5, h * 0.08));
    ctx.fillStyle = '#1d1d1d';
    ctx.fillRect(cx - w * 0.46, yb - h * 0.16, w * 0.14, h * 0.16);
    ctx.fillRect(cx + w * 0.32, yb - h * 0.16, w * 0.14, h * 0.16);
    ctx.fillStyle = '#ff5f4a';
    ctx.fillRect(cx - w * 0.42, yb - h * 0.26, w * 0.08, h * 0.05);
    ctx.fillRect(cx + w * 0.34, yb - h * 0.26, w * 0.08, h * 0.05);
    ctx.fillStyle = '#e8e2d0';
    ctx.fillRect(cx - w * 0.1, yb - h * 0.12, w * 0.2, h * 0.06);
    if (u > 40) {
      ctx.fillStyle = 'rgba(30,30,30,.75)'; ctx.font = fontFor(u * 0.1, 700);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('ميكروباص', cx, yb - h * 0.55, w * 0.7);
    }
  } else if (o.type === 'truck') {
    ctx.fillStyle = '#c9b48c';
    rr(ctx, cx - w / 2, yb - h, w, h, 4); ctx.fill();
    ctx.fillStyle = '#8a7a5a';
    ctx.fillRect(cx - w * 0.42, yb - h * 0.95, w * 0.84, h * 0.1);
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    for (var i = 1; i < 4; i++) ctx.fillRect(cx - w / 2, yb - h + (h * i / 4), w, 1);
    ctx.fillStyle = 'rgba(30,40,50,.55)';
    ctx.fillRect(cx - w * 0.3, yb - h * 0.99, w * 0.6, h * 0.12);
    ctx.fillStyle = '#ff5f4a';
    ctx.fillRect(cx - w * 0.46, yb - h * 0.2, w * 0.1, h * 0.05);
    ctx.fillRect(cx + w * 0.36, yb - h * 0.2, w * 0.1, h * 0.05);
    ctx.fillStyle = '#222';
    ctx.fillRect(cx - w * 0.44, yb - h * 0.18, w * 0.16, h * 0.18);
    ctx.fillRect(cx + w * 0.28, yb - h * 0.18, w * 0.16, h * 0.18);
  } else if (o.type === 'caro') {
    // كارو
    ctx.fillStyle = '#b8a06a';
    rr(ctx, cx - w * 0.46, yb - h * 0.62, w * 0.92, h * 0.34, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(40,30,15,.55)'; ctx.lineWidth = Math.max(0.8, w * 0.02);
    rr(ctx, cx - w * 0.46, yb - h * 0.62, w * 0.92, h * 0.34, 3); ctx.stroke();
    ctx.fillStyle = '#d9c583';
    rr(ctx, cx - w * 0.4, yb - h * 0.86, w * 0.8, h * 0.26, 3); ctx.fill();
    ctx.fillStyle = '#9a7a45';
    rr(ctx, cx - w * 0.24, yb - h * 1.02, w * 0.2, h * 0.34, 3); ctx.fill();
    ctx.fillStyle = '#6d4f2a';
    ctx.beginPath(); ctx.arc(cx - w * 0.14, yb - h * 1.06, h * 0.1, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#2a2a2a';
    ctx.beginPath(); ctx.arc(cx - w * 0.32, yb - h * 0.1, h * 0.14, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + w * 0.32, yb - h * 0.1, h * 0.14, 0, 6.3); ctx.fill();
    ctx.strokeStyle = '#c8b88a'; ctx.lineWidth = Math.max(0.7, w * 0.015);
    ctx.beginPath(); ctx.arc(cx - w * 0.32, yb - h * 0.1, h * 0.07, 0, 6.3); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + w * 0.32, yb - h * 0.1, h * 0.07, 0, 6.3); ctx.stroke();
  } else if (o.type === 'koshary') {
    ctx.fillStyle = '#c0552f';
    rr(ctx, cx - w * 0.45, yb - h * 0.75, w * 0.9, h * 0.72, 4); ctx.fill();
    ctx.fillStyle = '#f2b23a';
    ctx.beginPath(); ctx.moveTo(cx, yb - h * 1.35); ctx.lineTo(cx - w * 0.62, yb - h * 0.78); ctx.lineTo(cx + w * 0.62, yb - h * 0.78); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8e2d0';
    ctx.beginPath(); ctx.arc(cx - w * 0.18, yb - h * 0.8, h * 0.08, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + w * 0.16, yb - h * 0.8, h * 0.08, 0, 6.3); ctx.fill();
  } else if (o.type === 'pothole') {
    ctx.fillStyle = '#22262a';
    ctx.beginPath(); ctx.ellipse(cx, yb - u * 0.02, w * 0.62, w * 0.2, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.5)';
    ctx.beginPath(); ctx.ellipse(cx, yb - u * 0.03, w * 0.44, w * 0.13, 0, 0, 6.3); ctx.fill();
  } else if (o.type === 'trash') {
    ctx.fillStyle = '#6f6a4a';
    ctx.beginPath(); ctx.ellipse(cx, yb - h * 0.2, w * 0.55, h * 0.34, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#8d8760';
    ctx.beginPath(); ctx.ellipse(cx - w * 0.2, yb - h * 0.36, w * 0.24, h * 0.2, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#b0472f';
    ctx.fillRect(cx + w * 0.1, yb - h * 0.42, w * 0.2, h * 0.16);
  } else if (o.type === 'cat') {
    var bob = Math.sin(S.t * 12) * h * 0.05;
    ctx.fillStyle = '#c98a4b';
    ctx.beginPath(); ctx.ellipse(cx, yb - h * 0.4 + bob, w * 0.5, h * 0.28, 0, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + w * 0.3, yb - h * 0.62 + bob, h * 0.17, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + w * 0.2, yb - h * 0.78 + bob); ctx.lineTo(cx + w * 0.26, yb - h * 0.95 + bob); ctx.lineTo(cx + w * 0.36, yb - h * 0.76 + bob); ctx.fill();
    ctx.strokeStyle = '#c98a4b'; ctx.lineWidth = Math.max(1, u * 0.03);
    ctx.beginPath(); ctx.moveTo(cx - w * 0.45, yb - h * 0.4 + bob); ctx.quadraticCurveTo(cx - w * 0.9, yb - h * 0.7, cx - w * 0.75, yb - h * 0.95); ctx.stroke();
  } else if (o.type === 'pickup') {
    if (o.kind === 'coin') {
      var s2 = 1 + Math.sin(S.t * 6 + o.z) * 0.08;
      ctx.fillStyle = '#f2b23a';
      ctx.beginPath(); ctx.ellipse(cx, yb - u * 0.16, w * 0.42 * s2, w * 0.42 * s2, 0, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.ellipse(cx - w * 0.1, yb - u * 0.2, w * 0.14, w * 0.14, 0, 0, 6.3); ctx.fill();
    } else if (o.kind === 'tea') {
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      rr(ctx, cx - w * 0.2, yb - u * 0.3, w * 0.4, u * 0.24, 2); ctx.fill();
      ctx.fillStyle = '#b5651d';
      rr(ctx, cx - w * 0.18, yb - u * 0.26, w * 0.36, u * 0.16, 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      ctx.beginPath(); ctx.arc(cx, yb - u * 0.32, w * 0.1, 0, 6.3); ctx.fill();
    } else {
      ctx.fillStyle = '#d9a35b';
      ctx.beginPath(); ctx.ellipse(cx, yb - u * 0.16, w * 0.42, w * 0.26, 0, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#f0cf9a';
      ctx.beginPath(); ctx.ellipse(cx - w * 0.1, yb - u * 0.2, w * 0.18, w * 0.1, 0, 0, 6.3); ctx.fill();
    }
  }
  ctx.restore();
}

function drawTuk(cx, baseY, u, tuk, isPlayer) {
  var k = u * (isPlayer ? 0.44 : 0.28);
  var hw = k * 0.5;
  var fw = hw * 0.7;
  var HH = k * 1.0;
  var LL = k * 0.95;
  var dx = -LL * 0.40, dy = LL * 0.44;
  var YEL = '#f5c518', YEL2 = '#c99a06';
  var body = tuk.body, body2 = tuk.body2;
  var dark = '#141619';
  function P(x, y, z) { return [cx + x + z * dx, baseY - y - z * dy]; }
  function poly(pts, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var q = 1; q < pts.length; q++) ctx.lineTo(pts[q][0], pts[q][1]);
    ctx.closePath(); ctx.fill();
  }
  var i;

  ctx.save();

  // ظل
  ctx.fillStyle = 'rgba(0,0,0,.26)';
  ctx.beginPath();
  ctx.ellipse(cx + dx * 0.42, baseY - dy * 0.16, k * 0.62, k * 0.15, 0.14, 0, 6.3);
  ctx.fill();

  // العجلة الأمامية الواحدة
  var FW = P(-fw * 1.02, 0, 1);
  ctx.fillStyle = '#0e0e10';
  ctx.beginPath(); ctx.ellipse(FW[0], FW[1] - k * 0.03, k * 0.1, k * 0.09, 0.1, 0, 6.3); ctx.fill();

  // العجلتين الخلفيتين
  var rwA = P(-hw * 0.98, 0, 0), rwB = P(hw * 0.98, 0, 0);
  for (i = 0; i < 2; i++) {
    var w = i ? rwB : rwA;
    ctx.fillStyle = '#0e0e10';
    ctx.beginPath(); ctx.ellipse(w[0], w[1] - k * 0.11, k * 0.15, k * 0.125, 0.05, 0, 6.3); ctx.fill();
    ctx.fillStyle = YEL2;
    ctx.beginPath(); ctx.ellipse(w[0], w[1] - k * 0.11, k * 0.062, k * 0.052, 0.05, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#333';
    ctx.beginPath(); ctx.ellipse(w[0], w[1] - k * 0.11, k * 0.026, k * 0.022, 0.05, 0, 6.3); ctx.fill();
  }

  // شاسيه
  var chA = P(-hw * 1.02, HH * 0.1, 0), chB = P(-fw * 1.02, HH * 0.08, 1);
  ctx.strokeStyle = '#0b0b0d'; ctx.lineWidth = Math.max(1.2, k * 0.055);
  ctx.beginPath(); ctx.moveTo(chA[0], chA[1]); ctx.lineTo(chB[0], chB[1]); ctx.stroke();

  // ---------- جنب الكابينة (الشمال) ----------
  var sA = P(-hw * 0.99, HH * 0.12, 0), sB = P(-fw * 0.99, HH * 0.1, 1);
  var sC = P(-fw * 0.88, HH * 0.84, 1), sD = P(-hw * 0.94, HH * 0.88, 0);
  poly([sA, sB, sC, sD], '#17191c');
  var sg = ctx.createLinearGradient(sA[0], sA[1], sC[0], sC[1]);
  sg.addColorStop(0, body2); sg.addColorStop(1, body);
  poly([P(-hw * 0.988, HH * 0.44, 0), P(-fw * 0.988, HH * 0.42, 1),
        P(-fw * 0.9, HH * 0.7, 1), P(-hw * 0.955, HH * 0.72, 0)], sg);
  // حزام أصفر على الجنب
  poly([P(-hw * 0.985, HH * 0.3, 0), P(-fw * 0.985, HH * 0.28, 1),
        P(-fw * 0.95, HH * 0.42, 1), P(-hw * 0.965, HH * 0.44, 0)], YEL);
  // تحت الجنب أسود
  poly([P(-hw * 0.985, HH * 0.12, 0), P(-fw * 0.985, HH * 0.1, 1),
        P(-fw * 0.98, HH * 0.28, 1), P(-hw * 0.98, HH * 0.3, 0)], dark);

  // ---------- المقدمة ----------
  var FBL = P(-fw, HH * 0.1, 1), FBR = P(fw, HH * 0.1, 1);
  var FTR = P(fw * 0.9, HH * 0.62, 1), FTL = P(-fw * 0.9, HH * 0.62, 1);
  var fg = ctx.createLinearGradient(FBL[0], FBL[1], FTR[0], FTR[1]);
  fg.addColorStop(0, YEL); fg.addColorStop(1, YEL2);
  poly([FBL, FBR, FTR, FTL], fg);
  // كشافين مدورين
  var hlL = P(-fw * 0.52, HH * 0.34, 1), hlR = P(fw * 0.52, HH * 0.34, 1);
  for (i = 0; i < 2; i++) {
    var hl = i ? hlR : hlL;
    ctx.fillStyle = 'rgba(255,240,180,.35)';
    ctx.beginPath(); ctx.arc(hl[0], hl[1], k * 0.075, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#fff8d8';
    ctx.beginPath(); ctx.arc(hl[0], hl[1], k * 0.048, 0, 6.3); ctx.fill();
    ctx.strokeStyle = '#8c7a3a'; ctx.lineWidth = Math.max(0.6, k * 0.012);
    ctx.beginPath(); ctx.arc(hl[0], hl[1], k * 0.048, 0, 6.3); ctx.stroke();
  }
  // إزاز قدام
  var wA = P(-fw * 0.9, HH * 0.62, 1), wB = P(fw * 0.9, HH * 0.62, 1);
  var wC = P(fw * 0.84, HH * 0.88, 1), wD = P(-fw * 0.84, HH * 0.88, 1);
  poly([wA, wB, wC, wD], 'rgba(22,38,50,.92)');
  ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = Math.max(0.7, k * 0.014);
  var g1 = P(-fw * 0.66, HH * 0.66, 1), g2 = P(-fw * 0.2, HH * 0.84, 1);
  ctx.beginPath(); ctx.moveTo(g1[0], g1[1]); ctx.lineTo(g2[0], g2[1]); ctx.stroke();

  // عمودين السقف
  var pR = P(hw * 0.9, HH * 0.9, 0), pRT = P(hw * 0.98, HH * 1.0, 0);
  ctx.strokeStyle = '#1b1d20'; ctx.lineWidth = Math.max(1, k * 0.03);
  ctx.beginPath(); ctx.moveTo(pR[0], pR[1]); ctx.lineTo(pRT[0], pRT[1]); ctx.stroke();

  // ---------- ظهر الكابينة ----------
  var RBL = P(-hw, HH * 0.12, 0), RBR = P(hw, HH * 0.12, 0);
  var RTR = P(hw * 0.94, HH * 0.9, 0), RTL = P(-hw * 0.94, HH * 0.9, 0);
  ctx.beginPath();
  ctx.moveTo(RBL[0], RBL[1]);
  ctx.lineTo(RBR[0], RBR[1]);
  ctx.lineTo(RBR[0], RTR[1] + k * 0.07);
  ctx.quadraticCurveTo(RBR[0], RTR[1], RBR[0] - k * 0.08, RTR[1]);
  ctx.lineTo(RTL[0] + k * 0.08, RTL[1]);
  ctx.quadraticCurveTo(RTL[0], RTL[1], RTL[0], RTL[1] + k * 0.07);
  ctx.closePath();
  var rg = ctx.createLinearGradient(RBL[0], RBL[1], RBR[0], RTL[1]);
  rg.addColorStop(0, '#1b1e22'); rg.addColorStop(0.5, '#111316'); rg.addColorStop(1, '#1b1e22');
  ctx.fillStyle = rg; ctx.fill();
  var bg = ctx.createLinearGradient(RBL[0], 0, RBR[0], 0);
  bg.addColorStop(0, body2); bg.addColorStop(0.5, body); bg.addColorStop(1, body2);
  poly([P(-hw * 0.97, HH * 0.16, 0), P(hw * 0.97, HH * 0.16, 0),
        P(hw * 0.96, HH * 0.26, 0), P(-hw * 0.96, HH * 0.26, 0)], bg);

  // ---------- السقف المقوّس ----------
  var cA = P(-hw * 1.05, HH * 1.02, 0), cB = P(hw * 1.05, HH * 1.02, 0);
  var cC = P(fw * 1.02, HH * 0.94, 1), cD = P(-fw * 1.02, HH * 0.94, 1);
  var cg = ctx.createLinearGradient(cA[0], cA[1], cC[0], cC[1]);
  cg.addColorStop(0, '#2a2d31'); cg.addColorStop(0.5, '#15171a'); cg.addColorStop(1, '#26292d');
  ctx.beginPath();
  ctx.moveTo(cD[0], cD[1]);
  ctx.lineTo(cC[0], cC[1]);
  ctx.quadraticCurveTo(cB[0] + k * 0.06, cB[1] + k * 0.03, cB[0], cB[1]);
  ctx.quadraticCurveTo(cx + dx * 0.45, cA[1] - k * 0.13, cA[0], cA[1]);
  ctx.quadraticCurveTo(cD[0] - k * 0.04, cD[1] + k * 0.02, cD[0], cD[1]);
  ctx.closePath();
  ctx.fillStyle = cg; ctx.fill();
  // حرف السقف
  ctx.strokeStyle = '#3b3f44'; ctx.lineWidth = Math.max(1, k * 0.022);
  ctx.beginPath();
  ctx.moveTo(cA[0], cA[1]);
  ctx.quadraticCurveTo(cx + dx * 0.45, cA[1] - k * 0.14, cB[0], cB[1]);
  ctx.stroke();

  // ---------- اللافتة (اليافطة) ----------
  var pw = hw * 1.5, pxc = cx - pw / 2;
  var lines = tuk._lines || wrapText(tuk.slogan, pw * 0.9, fontFor(6, 700));
  var maxBH = HH * 0.34;
  var fs = Math.min(pw * (isPlayer ? 0.13 : 0.115), maxBH / (lines.length * 1.16 + 1.4));
  var nameFs = fs * 0.62, lh = fs * 1.16;
  var ph = lines.length * lh + nameFs * 1.8 + fs * 0.3;
  var ptop = baseY - HH * 0.78;
  ctx.fillStyle = YEL;
  rr(ctx, pxc - k * 0.035, ptop - k * 0.035, pw + k * 0.07, ph + k * 0.07, k * 0.03); ctx.fill();
  ctx.fillStyle = '#fffaf0';
  rr(ctx, pxc, ptop, pw, ph, k * 0.02); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.2)'; ctx.lineWidth = Math.max(0.6, u * 0.003);
  rr(ctx, pxc, ptop, pw, ph, k * 0.02); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1d2b33'; ctx.font = fontFor(fs, 700);
  var ty = ptop + fs * 0.62;
  for (i = 0; i < lines.length; i++) { ctx.fillText(lines[i], cx, ty, pw * 0.94); ty += lh; }
  ctx.fillStyle = YEL2; ctx.font = fontFor(nameFs, 700);
  ctx.fillText(tuk.name, cx, ty + nameFs * 0.25, pw * 0.85);

  // ---------- فوانيس ورا ----------
  ctx.fillStyle = '#e03b2a';
  rr(ctx, RBL[0] + k * 0.03, baseY - HH * 0.29, k * 0.075, HH * 0.055, 2); ctx.fill();
  rr(ctx, RBR[0] - k * 0.105, baseY - HH * 0.29, k * 0.075, HH * 0.055, 2); ctx.fill();
  // دلاية/نمرة
  ctx.fillStyle = '#e8e2d0';
  rr(ctx, cx - k * 0.085, baseY - HH * 0.19, k * 0.17, HH * 0.045, 1.5); ctx.fill();

  // ---------- رفارف صفرا على العجل ----------
  ctx.strokeStyle = YEL; ctx.lineWidth = Math.max(1, k * 0.035);
  for (i = 0; i < 2; i++) {
    var wf = i ? rwB : rwA;
    ctx.beginPath();
    ctx.ellipse(wf[0], wf[1] - k * 0.11, k * 0.17, k * 0.14, 0.05, Math.PI * 0.95, Math.PI * 2.05);
    ctx.stroke();
  }

  // ---------- المرايات ----------
  for (i = 0; i < 2; i++) {
    var sgn = i ? 1 : -1;
    var m1 = P(sgn * fw * 0.92, HH * 0.84, 1), m2 = P(sgn * fw * 1.55, HH * 0.9, 1);
    ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = Math.max(0.8, k * 0.014);
    ctx.beginPath(); ctx.moveTo(m1[0], m1[1]); ctx.lineTo(m2[0], m2[1]); ctx.stroke();
    ctx.fillStyle = '#1d2b33';
    rr(ctx, m2[0] - k * 0.03, m2[1] - k * 0.02, k * 0.06, k * 0.042, 2); ctx.fill();
    ctx.fillStyle = 'rgba(180,220,235,.5)';
    rr(ctx, m2[0] - k * 0.024, m2[1] - k * 0.014, k * 0.042, k * 0.026, 1.5); ctx.fill();
  }

  ctx.restore();
}

function drawObjects() {
  var list = objs.slice().sort(function (a, b) { return b.z - a.z; });
  for (var i = 0; i < list.length; i++) {
    var o = list[i], z = o.z;
    if (z < -4 || z > ZFAR) continue;
    if (o.type === 'tuk') {
      var u = unit(z);
      drawTuk(sx(o.x, z), sy(z), u * 1.05, o.tuk, false);
    } else {
      drawVehicle(o, z);
    }
  }
}

function drawPlayer() {
  var u = unit(0) * 1.42;
  var wpx = u * 0.8;
  var cx = clamp(sx(P.x, 0), wpx / 2 + 8, VW - wpx / 2 - 8);
  var baseY = VH - Math.min(VH * 0.115, 98);
  ctx.save();
  var ang = P.tilt * 0.12 + Math.sin(S.t * 18) * P.wobble;
  var hop = 0;
  if (S.flip > 0) {
    var pr = 1 - S.flip / S.flipDur;
    var ease = pr < 0.5 ? 2 * pr * pr : 1 - Math.pow(-2 * pr + 2, 2) / 2;
    ang += Math.PI * 2 * ease * (P.tx >= P.x ? 1 : -1);
    hop = Math.sin(Math.PI * pr) * u * 0.5;
    if (pr > 0.15 && pr < 0.9 && Math.random() < 0.4) {
      addDust(cx + rnd(-20, 20), baseY - hop - 6, 1, 'rgba(235,220,190,');
    }
  }
  ctx.translate(cx, baseY - hop);
  ctx.rotate(ang);
  ctx.translate(-cx, -baseY);
  if (S.invuln > 0 && Math.floor(S.t * 12) % 2 === 0) ctx.globalAlpha = 0.55;
  var me = TUKS[S.char];
  drawTuk(cx, baseY, u, { body: me.body, body2: me.body2, roof: me.roof, slogan: PLAYER_SLOGAN, name: me.name }, true);
  ctx.restore();
  // boost flames
  if (S.boost > 0) {
    for (var i = 0; i < 3; i++) {
      ctx.fillStyle = 'rgba(255,' + (140 + i * 30) + ',60,' + (0.5 - i * 0.12) + ')';
      ctx.beginPath();
      ctx.ellipse(cx + rnd(-16, 16), baseY - 10 - i * 8, rnd(6, 14), rnd(3, 7), 0, 0, 6.3);
      ctx.fill();
    }
  }
}

function drawParticles() {
  for (var i = 0; i < parts.length; i++) {
    var p = parts[i];
    var a = 1 - p.t / p.life;
    ctx.fillStyle = p.col + (a * 0.5).toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + (1 - a)), 0, 6.3); ctx.fill();
  }
}

function wrapText(txt, maxW, font) {
  ctx.font = font;
  var words = txt.split(' '), lines = [], cur = '';
  for (var i = 0; i < words.length; i++) {
    var test = cur ? cur + ' ' + words[i] : words[i];
    if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = words[i]; }
    else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawBubbles() {
  for (var i = 0; i < bubbles.length; i++) {
    var b = bubbles[i];
    var a = b.t < 0.15 ? b.t / 0.15 : (b.t > b.life - 0.4 ? (b.life - b.t) / 0.4 : 1);
    a = clamp(a, 0, 1);
    var fs = 15, nameFs = 11;
    var maxW = Math.min(VW * 0.82, 340) - 28;
    var lines = wrapText(b.txt, maxW, fontFor(fs, 700));
    var wBox = 0;
    ctx.font = fontFor(fs, 700);
    for (var l = 0; l < lines.length; l++) wBox = Math.max(wBox, ctx.measureText(lines[l]).width);
    wBox = Math.min(maxW, wBox) + 28;
    var hBox = 16 + lines.length * (fs + 4) + (b.name ? 18 : 0);
    var bx = clamp(b.x - wBox / 2, 8, VW - wBox - 8);
    var by = clamp(b.y - hBox / 2, 60, VH - hBox - 90);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(10,26,32,.92)';
    rr(ctx, bx, by, wBox, hBox, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(242,178,58,.85)'; ctx.lineWidth = 2;
    rr(ctx, bx, by, wBox, hBox, 14); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    var ty = by + 9;
    if (b.name) {
      ctx.fillStyle = '#f2b23a';
      ctx.font = fontFor(nameFs, 700);
      ctx.fillText(b.name, bx + wBox / 2, ty, wBox - 16);
      ty += 18;
    }
    ctx.fillStyle = b.color || '#fff';
    ctx.font = fontFor(fs, 700);
    for (var k = 0; k < lines.length; k++) {
      ctx.fillText(lines[k], bx + wBox / 2, ty, wBox - 16);
      ty += fs + 4;
    }
    ctx.restore();
  }
}

function render() {
  var st = STREETS[S.level % STREETS.length];
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  var sh = S.shake;
  if (sh > 0) ctx.translate(rnd(-sh, sh) * 0.5, rnd(-sh, sh) * 0.5);

  ctx.fillStyle = skyGrad;
  ctx.fillRect(-20, -20, VW + 40, HOR + 60);

  // sun / moon
  ctx.fillStyle = st.sun;
  ctx.globalAlpha = 0.9;
  ctx.beginPath(); ctx.arc(VW * 0.76, HOR * 0.42, VH * 0.045, 0, 6.3); ctx.fill();
  ctx.globalAlpha = 1;

  drawSkyline(st);
  drawRoad(st);
  drawProps(st);
  drawObjects();
  drawPlayer();
  drawParticles();

  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VW, VH);
  drawBubbles();
}

window.TUK_DEBUG = { state: S, player: P, objs: objs, start: startGame, drawTuk: drawTuk, TUKS: TUKS, slogans: PLAYER_SLOGAN };
boot();
})();
