(() => {
  'use strict';
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const params = new URLSearchParams(location.search);
  const DEMO = params.has('demo');
  const SCENE = params.get('scene') || 'race';
  const TOTAL_LAPS = 3;
  const ROAD_HALF = 88;
  const keys = Object.create(null);
  let audio = null, soundOn = false;

  const control = [
    [420, 760], [760, 420], [1250, 330], [1710, 430], [2050, 760],
    [1980, 1160], [1560, 1390], [1030, 1320], [650, 1450], [330, 1160]
  ];
  function catmull(p0, p1, p2, p3, t) {
    const t2 = t * t, t3 = t2 * t;
    return [
      0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
      0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
    ];
  }
  const center = [];
  for (let i = 0; i < control.length; i++) {
    const p0 = control[(i - 1 + control.length) % control.length];
    const p1 = control[i], p2 = control[(i + 1) % control.length], p3 = control[(i + 2) % control.length];
    for (let j = 0; j < 64; j++) center.push(catmull(p0, p1, p2, p3, j / 64));
  }
  const N = center.length;
  const segLen = [];
  let trackLength = 0;
  for (let i = 0; i < N; i++) {
    const a = center[i], b = center[(i + 1) % N];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    segLen.push(d); trackLength += d;
  }
  function pointAt(indexFloat) {
    const i = ((Math.floor(indexFloat) % N) + N) % N;
    const f = indexFloat - Math.floor(indexFloat);
    const a = center[i], b = center[(i + 1) % N];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  }
  function tangentAt(indexFloat) {
    const a = pointAt(indexFloat - 1.5), b = pointAt(indexFloat + 1.5);
    const dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1;
    return [dx / m, dy / m];
  }
  function nearestIndex(x, y, hint = 0) {
    let best = hint, bestD = Infinity;
    for (let k = -90; k <= 90; k++) {
      const i = ((hint + k) % N + N) % N;
      const dx = center[i][0] - x, dy = center[i][1] - y, d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = i; }
    }
    if (bestD > 260 * 260) {
      for (let i = 0; i < N; i++) {
        const dx = center[i][0] - x, dy = center[i][1] - y, d = dx * dx + dy * dy;
        if (d < bestD) { bestD = d; best = i; }
      }
    }
    return { index: best, dist: Math.sqrt(bestD) };
  }
  function angleLerp(a, b, t) {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  }
  function fmtTime(sec) {
    if (sec == null || !isFinite(sec)) return '--:--.-';
    const m = Math.floor(sec / 60), s = sec - m * 60;
    return `${m}:${s.toFixed(1).padStart(4, '0')}`;
  }
  function beep(freq = 660, dur = 0.07) {
    if (!soundOn) return;
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = freq; o.type = 'square';
      g.gain.setValueAtTime(0.035, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
      o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
    } catch (_) {}
  }

  const start = pointAt(0), startTan = tangentAt(0);
  function makeCar(x, y, angle, color, name, ai = false) {
    return { x, y, angle, vx: 0, vy: 0, color, name, ai, s: 0, speed: 0, lane: 0, lap: 1, finished: false };
  }
  const player = makeCar(start[0] - startTan[0] * 46, start[1] - startTan[1] * 46, Math.atan2(startTan[1], startTan[0]), '#ff7a00', 'YOU');
  const rivals = [
    ['#22c55e', 'NOVA', -34, 0.92], ['#38bdf8', 'KAI', 30, 0.88], ['#e879f9', 'MIRA', -8, 0.95], ['#facc15', 'BIMA', 48, 0.84]
  ].map((r, i) => {
    const s = -30 - i * 18;
    const p = pointAt(s), t = tangentAt(s), n = [-t[1], t[0]];
    const c = makeCar(p[0] + n[0] * r[2], p[1] + n[1] * r[2], Math.atan2(t[1], t[0]), r[0], r[1], true);
    c.s = s; c.lane = r[2]; c.baseSpeed = 235 * r[3]; return c;
  });

  let state = SCENE === 'menu' ? 'menu' : 'race';
  let paused = false, raceTime = 0, lapStart = 0, bestLap = Infinity, lastLap = null;
  let checkpoints = [false, false, false];
  let prevFrac = 0, message = DEMO ? '' : 'Press ↑ / W to launch';
  let finishedAt = null;
  if (SCENE === 'finish') {
    state = 'finished'; raceTime = 96.4; bestLap = 30.8; lastLap = 31.6; player.lap = TOTAL_LAPS + 1;
    const p = pointAt(18), t = tangentAt(18);
    player.x = p[0]; player.y = p[1]; player.angle = Math.atan2(t[1], t[0]); player.vx = t[0] * 160; player.vy = t[1] * 160;
    rivals.forEach((c, i) => { c.s = 500 - i * 70; });
  }
  if (DEMO && SCENE === 'race') {
    const s = Number(params.get('s') || 150);
    const p = pointAt(s), t = tangentAt(s);
    player.x = p[0]; player.y = p[1]; player.angle = Math.atan2(t[1], t[0]); player.vx = t[0] * 250; player.vy = t[1] * 250;
    player.lap = Number(params.get('lap') || 2); raceTime = 43.7; lapStart = 12.4; bestLap = 31.2;
    rivals.forEach((c, i) => { c.s = s - 36 - i * 42; });
  }

  function reset() {
    const p = pointAt(-8), t = tangentAt(-8);
    player.x = p[0]; player.y = p[1]; player.angle = Math.atan2(t[1], t[0]); player.vx = player.vy = 0; player.lap = 1;
    rivals.forEach((c, i) => { c.s = -28 - i * 18; c.lap = 1; });
    state = 'race'; paused = false; raceTime = 0; lapStart = 0; bestLap = Infinity; lastLap = null;
    checkpoints = [false, false, false]; prevFrac = 0; finishedAt = null; message = 'GO!';
  }

  function input() {
    const demo = DEMO && state === 'race';
    if (demo) {
      const near = nearestIndex(player.x, player.y, Math.round(player.s || 0));
      player.s = near.index;
      const target = pointAt(near.index + 34);
      const want = Math.atan2(target[1] - player.y, target[0] - player.x);
      let d = (want - player.angle) % (Math.PI * 2);
      if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
      return { up: true, down: Math.abs(d) > 1.15, left: d < -0.06, right: d > 0.06 };
    }
    return {
      up: !!(keys.ArrowUp || keys.KeyW || keys.up),
      down: !!(keys.ArrowDown || keys.KeyS || keys.down || keys.Space),
      left: !!(keys.ArrowLeft || keys.KeyA || keys.left),
      right: !!(keys.ArrowRight || keys.KeyD || keys.right)
    };
  }

  function updatePlayer(dt) {
    const inp = input();
    const near = nearestIndex(player.x, player.y, Math.round(player.s || 0));
    player.s = near.index;
    const offroad = near.dist > ROAD_HALF;
    const speed = Math.hypot(player.vx, player.vy);
    const steer = (inp.left ? -1 : 0) + (inp.right ? 1 : 0);
    const steerPower = 2.45 * Math.min(1, speed / 170 + 0.18) * (speed < 8 && inp.up ? 0.35 : 1);
    player.angle += steer * steerPower * dt * (speed < 2 && !inp.up ? 0 : 1);
    const fx = Math.cos(player.angle), fy = Math.sin(player.angle);
    const forwardSpeed = player.vx * fx + player.vy * fy;
    const maxSpeed = offroad ? 150 : 355;
    if (inp.up && forwardSpeed < maxSpeed) { player.vx += fx * 310 * dt; player.vy += fy * 310 * dt; }
    if (inp.down) {
      if (forwardSpeed > 18) { player.vx -= fx * 390 * dt; player.vy -= fy * 390 * dt; }
      else { player.vx -= fx * 120 * dt; player.vy -= fy * 120 * dt; }
    }
    const drag = offroad ? 1.55 : 0.42;
    const grip = Math.exp(-drag * dt);
    player.vx *= grip; player.vy *= grip;
    // Kill most sideways slide, keep a little drift for feel.
    const latX = -fy, latY = fx;
    const lat = player.vx * latX + player.vy * latY;
    player.vx -= latX * lat * Math.min(1, 7.5 * dt);
    player.vy -= latY * lat * Math.min(1, 7.5 * dt);
    player.x += player.vx * dt; player.y += player.vy * dt;
    player.x = Math.max(40, Math.min(2360, player.x));
    player.y = Math.max(40, Math.min(1560, player.y));
    player.offroad = offroad;
    player.speedKmh = Math.round(Math.hypot(player.vx, player.vy) * 0.72);

    const frac = near.index / N;
    [0.25, 0.5, 0.75].forEach((cp, i) => { if (Math.abs(frac - cp) < 0.035) checkpoints[i] = true; });
    if (prevFrac > 0.88 && frac < 0.12 && checkpoints.every(Boolean) && raceTime > 4) {
      const lapTime = raceTime - lapStart;
      lastLap = lapTime; bestLap = Math.min(bestLap, lapTime); lapStart = raceTime;
      checkpoints = [false, false, false];
      player.lap++;
      if (player.lap > TOTAL_LAPS) { state = 'finished'; finishedAt = raceTime; message = 'FINISH!'; beep(880, 0.16); }
      else { message = `Lap ${player.lap}`; beep(720, 0.08); }
    }
    prevFrac = frac;
  }

  function updateRivals(dt) {
    for (const c of rivals) {
      const ahead = tangentAt(c.s + 18), here = tangentAt(c.s);
      const curve = Math.abs(Math.atan2(ahead[1], ahead[0]) - Math.atan2(here[1], here[0]));
      const target = c.baseSpeed * (curve > 0.55 ? 0.72 : curve > 0.3 ? 0.86 : 1);
      c.speed += (target - c.speed) * Math.min(1, dt * 1.8);
      c.s += (c.speed * dt) / (trackLength / N);
      if (c.s >= N) { c.s -= N; c.lap++; }
      const p = pointAt(c.s), t = tangentAt(c.s), n = [-t[1], t[0]];
      const wobble = Math.sin(raceTime * 0.7 + c.lane) * 5;
      c.x = p[0] + n[0] * (c.lane + wobble); c.y = p[1] + n[1] * (c.lane + wobble);
      c.angle = Math.atan2(t[1], t[0]);
      c.speedKmh = Math.round(c.speed * 0.72);
    }
  }

  function rank() {
    const all = [player, ...rivals].map(c => ({ c, prog: (c.lap - 1) * N + (c.s || 0) })).sort((a, b) => b.prog - a.prog);
    return all.findIndex(x => x.c === player) + 1;
  }

  function drawTrack(camX, camY) {
    ctx.save(); ctx.translate(-camX, -camY);
    // Grass + subtle mowing stripes
    ctx.fillStyle = '#14532d'; ctx.fillRect(camX - 80, camY - 80, W + 160, H + 160);
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let x = Math.floor((camX - 80) / 120) * 120; x < camX + W + 120; x += 240) ctx.fillRect(x, camY - 80, 120, H + 160);
    // Outer glow / runoff
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = ROAD_HALF * 2 + 34;
    ctx.beginPath(); center.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = ROAD_HALF * 2 + 18;
    ctx.beginPath(); center.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = '#26313d'; ctx.lineWidth = ROAD_HALF * 2;
    ctx.beginPath(); center.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.stroke();
    // Center dashes
    ctx.strokeStyle = 'rgba(255,255,255,.72)'; ctx.lineWidth = 5; ctx.setLineDash([26, 30]);
    ctx.beginPath(); center.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
    // Start / finish checker line
    const p0 = pointAt(0), t0 = tangentAt(0), n0 = [-t0[1], t0[0]];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) {
      const along = (r - 1.5) * 13, side = (c - 6) * (ROAD_HALF * 2 / 12);
      ctx.fillStyle = (r + c) % 2 ? '#0f172a' : '#f8fafc';
      ctx.save(); ctx.translate(p0[0] + t0[0] * along + n0[0] * side, p0[1] + t0[1] * along + n0[1] * side); ctx.rotate(Math.atan2(t0[1], t0[0]));
      ctx.fillRect(-6.5, -ROAD_HALF / 6, 13, ROAD_HALF / 6); ctx.restore();
    }
    // Gantry
    ctx.fillStyle = '#111827'; ctx.fillRect(p0[0] + n0[0] * (ROAD_HALF + 22) - 10, p0[1] + n0[1] * (ROAD_HALF + 22) - 10, 20, 20);
    ctx.fillRect(p0[0] - n0[0] * (ROAD_HALF + 22) - 10, p0[1] - n0[1] * (ROAD_HALF + 22) - 10, 20, 20);
    ctx.strokeStyle = '#ffb020'; ctx.lineWidth = 10; ctx.beginPath();
    ctx.moveTo(p0[0] + n0[0] * (ROAD_HALF + 22), p0[1] + n0[1] * (ROAD_HALF + 22));
    ctx.lineTo(p0[0] - n0[0] * (ROAD_HALF + 22), p0[1] - n0[1] * (ROAD_HALF + 22)); ctx.stroke();
    // Trees and tire stacks (deterministic decorations)
    for (let i = 0; i < 90; i++) {
      const x = 90 + ((i * 173) % 2220), y = 80 + ((i * 281) % 1440);
      if (nearestIndex(x, y, Math.floor((x + y) % N)).dist < ROAD_HALF + 44) continue;
      ctx.fillStyle = '#052e16'; ctx.beginPath(); ctx.arc(x, y, 18 + (i % 5) * 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.arc(x - 5, y - 6, 11 + (i % 4) * 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawCar(c, isPlayer = false) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.angle);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(4, 7, 34, 18, 0, 0, Math.PI * 2); ctx.fill();
    if (isPlayer && Math.hypot(c.vx, c.vy) > 120) {
      ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.moveTo(-34, -6); ctx.lineTo(-58 - Math.random() * 16, 0); ctx.lineTo(-34, 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.moveTo(-34, -3); ctx.lineTo(-48, 0); ctx.lineTo(-34, 3); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#111827';
    [[-22, -18], [18, -18], [-22, 12], [18, 12]].forEach(([x, y]) => { ctx.fillRect(x, y, 15, 8); });
    ctx.fillStyle = c.color;
    ctx.beginPath(); ctx.roundRect(-34, -17, 68, 34, 12); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.roundRect(-24, -13, 42, 10, 6); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(-12, -11, 28, 22, 7); ctx.fill();
    ctx.fillStyle = '#bae6fd'; ctx.beginPath(); ctx.roundRect(6, -9, 10, 18, 4); ctx.fill();
    ctx.fillStyle = '#111827'; ctx.fillRect(-39, -19, 8, 38);
    ctx.fillStyle = '#fff'; ctx.font = '900 13px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(isPlayer ? '7' : c.name.slice(0, 1), -2, 0);
    ctx.restore();
    if (isPlayer) {
      ctx.save(); ctx.fillStyle = '#fff'; ctx.font = '800 12px Arial'; ctx.textAlign = 'center';
      ctx.fillText('YOU', c.x, c.y - 34); ctx.restore();
    }
  }

  function drawHUD() {
    ctx.save();
    ctx.fillStyle = 'rgba(3,7,18,.62)'; ctx.beginPath(); ctx.roundRect(18, 16, 292, 104, 16); ctx.fill();
    ctx.fillStyle = '#ffb020'; ctx.font = '900 25px Arial'; ctx.textAlign = 'left';
    ctx.fillText(`LAP ${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 36, 50);
    ctx.fillStyle = '#fff'; ctx.font = '800 18px Arial';
    ctx.fillText(`TIME ${fmtTime(raceTime)}`, 36, 80);
    ctx.font = '700 14px Arial'; ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`BEST ${fmtTime(bestLap)}   LAST ${fmtTime(lastLap)}`, 36, 104);
    ctx.fillStyle = 'rgba(3,7,18,.62)'; ctx.beginPath(); ctx.roundRect(W - 252, 16, 234, 104, 16); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '900 44px Arial'; ctx.textAlign = 'right';
    ctx.fillText(`${player.speedKmh || 0}`, W - 92, 66);
    ctx.font = '800 16px Arial'; ctx.fillStyle = '#ffb020'; ctx.fillText('km/h', W - 34, 66);
    ctx.fillStyle = '#fff'; ctx.font = '900 20px Arial'; ctx.fillText(`POS ${rank()}/5`, W - 34, 98);
    if (player.offroad && state === 'race') { ctx.fillStyle = '#fca5a5'; ctx.font = '900 16px Arial'; ctx.textAlign = 'center'; ctx.fillText('OFF TRACK — SLOW!', W / 2, 34); }
    // Minimap
    const mx = W - 218, my = H - 150, mw = 190, mh = 122;
    ctx.fillStyle = 'rgba(3,7,18,.58)'; ctx.beginPath(); ctx.roundRect(mx - 10, my - 10, mw + 20, mh + 20, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 5; ctx.beginPath();
    center.forEach((p, i) => { const x = mx + (p[0] / 2400) * mw, y = my + (p[1] / 1600) * mh; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.closePath(); ctx.stroke();
    for (const c of rivals) { ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(mx + (c.x / 2400) * mw, my + (c.y / 1600) * mh, 4, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ff7a00'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(mx + (player.x / 2400) * mw, my + (player.y / 1600) * mh, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (message && state === 'race') { ctx.fillStyle = '#fff'; ctx.font = '900 22px Arial'; ctx.textAlign = 'center'; ctx.fillText(message, W / 2, H - 28); }
    ctx.restore();
  }

  function overlay(title, lines) {
    ctx.save();
    ctx.fillStyle = 'rgba(3,7,18,.58)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffb020'; ctx.font = '900 58px Arial'; ctx.textAlign = 'center';
    ctx.fillText(title, W / 2, 176);
    ctx.fillStyle = '#fff'; ctx.font = '700 22px Arial';
    lines.forEach((line, i) => ctx.fillText(line, W / 2, 226 + i * 34));
    ctx.restore();
  }

  function render() {
    const camX = Math.max(0, Math.min(2400 - W, player.x - W / 2));
    const camY = Math.max(0, Math.min(1600 - H, player.y - H / 2));
    drawTrack(camX, camY);
    ctx.save(); ctx.translate(-camX, -camY);
    rivals.forEach(c => drawCar(c));
    drawCar(player, true);
    ctx.restore();
    drawHUD();
    if (state === 'menu') overlay('KNALPOT GRAND PRIX', ['3 laps · 5 cars · one finish line', 'Press Enter or W to start', 'WASD / arrows drive · Space brake · R restart']);
    if (paused) overlay('PAUSED', ['Press P to resume']);
    if (state === 'finished') overlay('FINISH!', [`Total time ${fmtTime(finishedAt ?? raceTime)}`, `Best lap ${fmtTime(bestLap)}`, 'Press R to race again']);
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    if (!paused && state === 'race') { raceTime += dt; updatePlayer(dt); updateRivals(dt); if (message && raceTime > 2 && !DEMO) message = ''; }
    if (state === 'finished') { player.vx *= 0.985; player.vy *= 0.985; player.x += player.vx * dt; player.y += player.vy * dt; }
    render();
    requestAnimationFrame(frame);
  }

  window.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.code === 'Enter' && state === 'menu') { state = 'race'; message = 'GO!'; }
    if (e.code === 'KeyW' && state === 'menu') state = 'race';
    if (e.code === 'KeyR') reset();
    if (e.code === 'KeyP') paused = !paused;
    if (e.code === 'KeyM') { soundOn = !soundOn; beep(520, 0.06); }
  });
  window.addEventListener('keyup', e => { keys[e.code] = false; });
  document.querySelectorAll('.touch button').forEach(btn => {
    const k = btn.dataset.key;
    const on = e => { e.preventDefault(); keys[k] = true; if (state === 'menu') state = 'race'; };
    const off = e => { e.preventDefault(); keys[k] = false; };
    btn.addEventListener('pointerdown', on); btn.addEventListener('pointerup', off); btn.addEventListener('pointerleave', off); btn.addEventListener('pointercancel', off);
  });
  canvas.addEventListener('pointerdown', () => { if (state === 'menu') state = 'race'; });
  requestAnimationFrame(frame);
})();
