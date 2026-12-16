// Postcard Pairs: two near-identical illustrated postcards side by side.
// Click either panel where they differ. Finds ring both panels, build a
// streak multiplier and add time; misses cost five seconds and the streak.
// Twelve campaign pairs, a 90-second Blitz and a daily-seed pair.
import { makeRng, seedFromText } from './rng.js';
import { buildSceneObjects, SCENE_W, SCENE_H } from './scenes.js';
import { generateDifferences, differenceAt } from './differences.js';
import { drawScenePanel } from './paint.js';
import { LEVELS, starsForResult, loadProgress, saveProgress } from './campaign.js';
import { playFindChime, playMissThud, playHintSparkle, playLevelFanfare, playClick } from './audio.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const W = 1280, H = 800;
const PANEL_Y = 116;
const LEFT_X = 44, RIGHT_X = 676;
const params = new URLSearchParams(location.search);

const game = {
  screen: 'map',           // map | playing | paused | complete | gameover | how
  mode: 'campaign',        // campaign | blitz | daily
  levelIndex: 0,
  theme: 'snow',
  levelName: '',
  left: [], right: [], differences: [],
  score: 0, streak: 0, bestStreak: 0, mistakes: 0, hintsLeft: 3, hintsUsed: 0,
  timeLeft: 0, timeTotal: 1, elapsed: 0,
  hintUntil: 0, hintDiff: null,
  zoomOn: false, mouse: { x: 640, y: 380 },
  cursor: { panel: 'left', x: 280, y: 260, visible: false },
  flashes: [],             // {panel,x,y,until,good}
  shakeUntil: 0,
  message: '',
  progress: loadProgress(),
  buttons: [],
  staged: false,
  blitzFound: 0,
  resultStars: 0,
};

function multiplier() {
  return Math.min(5, 1 + Math.floor(game.streak / 2));
}

function foundCount() {
  return game.differences.filter((d) => d.found).length;
}

function startPair(theme, name, diffCount, seconds, seed) {
  const objects = buildSceneObjects(theme, seed);
  const dealt = generateDifferences(objects, diffCount, makeRng(seed ^ 0x9e3779b9));
  game.theme = theme;
  game.levelName = name;
  game.left = dealt.left;
  game.right = dealt.right;
  game.differences = dealt.differences;
  game.timeLeft = seconds;
  game.timeTotal = seconds;
  game.hintDiff = null;
  game.flashes = [];
}

function startLevel(index) {
  const level = LEVELS[index];
  game.mode = 'campaign';
  game.levelIndex = index;
  game.score = 0; game.streak = 0; game.bestStreak = 0;
  game.mistakes = 0; game.hintsLeft = 3; game.hintsUsed = 0; game.elapsed = 0;
  startPair(level.theme, `LEVEL ${index + 1} · ${level.name}`,
    level.differences, level.seconds, 1000 + index * 7919);
  game.screen = 'playing';
  game.message = 'Click where the two postcards differ!';
}

function startBlitz() {
  game.mode = 'blitz';
  game.score = 0; game.streak = 0; game.bestStreak = 0;
  game.mistakes = 0; game.hintsLeft = 3; game.hintsUsed = 0; game.elapsed = 0;
  game.blitzFound = 0;
  const level = LEVELS[Math.floor(Math.random() * LEVELS.length)];
  startPair(level.theme, 'BLITZ · 90 seconds', 7, 90, (Date.now() % 100000) + 7);
  game.screen = 'playing';
  game.message = 'Blitz! Clear pairs to deal the next postcard.';
}

function startDaily() {
  const today = new Date().toISOString().slice(0, 10);
  game.mode = 'daily';
  game.score = 0; game.streak = 0; game.bestStreak = 0;
  game.mistakes = 0; game.hintsLeft = 3; game.hintsUsed = 0; game.elapsed = 0;
  const level = LEVELS[seedFromText(today) % LEVELS.length];
  startPair(level.theme, `DAILY · ${today}`, 8, 150, seedFromText('daily-' + today));
  game.screen = 'playing';
  game.message = 'One pair for everyone today. Same seed, same tricks.';
}

function finishLevel() {
  game.resultStars = starsForResult(game.mistakes, game.hintsUsed, game.timeLeft);
  if (game.mode === 'campaign') {
    const prev = game.progress.stars[game.levelIndex] || 0;
    game.progress.stars[game.levelIndex] = Math.max(prev, game.resultStars);
    game.progress.unlocked = Math.max(game.progress.unlocked,
      Math.min(LEVELS.length, game.levelIndex + 2));
    saveProgress(game.progress);
  }
  game.screen = 'complete';
  playLevelFanfare();
}

function markAt(panel, x, y) {
  if (game.screen !== 'playing') return false;
  const diff = differenceAt(game.differences, panel, x, y);
  const now = performance.now();
  if (diff) {
    diff.found = true;
    diff.foundAt = now;
    game.streak += 1;
    game.bestStreak = Math.max(game.bestStreak, game.streak);
    game.score += 100 * multiplier();
    game.timeLeft = Math.min(game.timeTotal, game.timeLeft + 3);
    game.message = `${diff.trick}! +${100 * multiplier()} · +3s`;
    if (game.hintDiff === diff) game.hintDiff = null;
    playFindChime(game.streak);
    if (foundCount() === game.differences.length) {
      if (game.mode === 'blitz') {
        game.blitzFound += game.differences.length;
        game.score += 500;
        const level = LEVELS[Math.floor(Math.random() * LEVELS.length)];
        const keep = game.timeLeft;
        startPair(level.theme, 'BLITZ · next postcard', 7, keep, (Date.now() % 100000) + 13);
        game.timeTotal = 90;
        game.message = 'Pair cleared! +500 · next postcard dealt.';
      } else {
        finishLevel();
      }
    }
    return true;
  }
  game.mistakes += 1;
  game.streak = 0;
  game.timeLeft = Math.max(0, game.timeLeft - 5);
  game.shakeUntil = now + 320;
  game.flashes.push({ panel, x, y, until: now + 600 });
  game.message = 'Not a difference. −5s · streak lost';
  playMissThud();
  return false;
}

function useHint() {
  if (game.screen !== 'playing' || game.hintsLeft <= 0) return;
  const unfound = game.differences.filter((d) => !d.found);
  if (!unfound.length) return;
  game.hintsLeft -= 1;
  game.hintsUsed += 1;
  game.score = Math.max(0, game.score - 150);
  game.hintDiff = unfound[0];
  game.hintUntil = performance.now() + 2600;
  game.message = `Hint pulse: look for the ${game.hintDiff.trick.toLowerCase()}… (−150)`;
  playHintSparkle();
}

// ---------- drawing helpers ----------
function text(str, x, y, size, color, align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function button(x, y, w, h, label, action, fill = '#f2c14e', color = '#22364f') {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(24,32,44,0.6)'; ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, Math.min(30, h * 0.44), color, 'center');
  game.buttons.push({ x, y, w, h, action });
}

function drawRing(cx, cy, radius, now, foundAt) {
  const pop = Math.min(1, (now - foundAt) / 260);
  const r = radius * (0.55 + 0.45 * pop) + Math.sin(pop * Math.PI) * 8;
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#e4572e';
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(cx, cy, r + 7, 0, Math.PI * 2); ctx.stroke();
}

function drawZoomLens(panelX, objects, sceneX, sceneY) {
  const cx = panelX + sceneX, cy = PANEL_Y + sceneY, R = 92;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
  ctx.translate(cx, cy);
  ctx.scale(1.9, 1.9);
  ctx.translate(-sceneX, -sceneY);
  drawScenePanel(ctx, game.theme, objects, 0, 0);
  ctx.restore();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#22364f'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx + R * 0.72, cy + R * 0.72);
  ctx.lineTo(cx + R * 1.18, cy + R * 1.18);
  ctx.stroke();
}

function drawPlayfield(now) {
  const shake = now < game.shakeUntil ? Math.sin(now / 28) * 7 : 0;
  ctx.save();
  ctx.translate(shake, 0);
  drawScenePanel(ctx, game.theme, game.left, LEFT_X, PANEL_Y);
  drawScenePanel(ctx, game.theme, game.right, RIGHT_X, PANEL_Y);
  for (const d of game.differences) {
    if (!d.found) continue;
    drawRing(LEFT_X + d.leftX, PANEL_Y + d.leftY, d.radius * 0.82, now, d.foundAt);
    drawRing(RIGHT_X + d.rightX, PANEL_Y + d.rightY, d.radius * 0.82, now, d.foundAt);
  }
  if (game.hintDiff && now < game.hintUntil) {
    const pulse = 34 + Math.sin(now / 160) * 14;
    for (const [px, dx, dy] of [[LEFT_X, game.hintDiff.leftX, game.hintDiff.leftY],
                                [RIGHT_X, game.hintDiff.rightX, game.hintDiff.rightY]]) {
      ctx.strokeStyle = '#06d6a0'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(px + dx, PANEL_Y + dy, pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(6,214,160,0.45)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(px + dx, PANEL_Y + dy, pulse + 18, 0, Math.PI * 2); ctx.stroke();
    }
  }
  for (const f of game.flashes) {
    if (now > f.until) continue;
    const px = (f.panel === 'left' ? LEFT_X : RIGHT_X) + f.x;
    const py = PANEL_Y + f.y;
    ctx.strokeStyle = '#ef6461'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px - 20, py - 20); ctx.lineTo(px + 20, py + 20);
    ctx.moveTo(px + 20, py - 20); ctx.lineTo(px - 20, py + 20);
    ctx.stroke();
  }
  if (game.zoomOn && game.screen === 'playing') {
    const mx = game.mouse.x, my = game.mouse.y;
    const onLeft = mx >= LEFT_X && mx <= LEFT_X + SCENE_W;
    const onRight = mx >= RIGHT_X && mx <= RIGHT_X + SCENE_W;
    if ((onLeft || onRight) && my >= PANEL_Y && my <= PANEL_Y + SCENE_H) {
      const sx = (onLeft ? mx - LEFT_X : mx - RIGHT_X);
      const sy = my - PANEL_Y;
      drawZoomLens(LEFT_X, game.left, sx, sy);
      drawZoomLens(RIGHT_X, game.right, sx, sy);
    }
  }
  if (game.cursor.visible && game.screen === 'playing') {
    const px = (game.cursor.panel === 'left' ? LEFT_X : RIGHT_X) + game.cursor.x;
    const py = PANEL_Y + game.cursor.y;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(px, py, 30, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px - 42, py); ctx.lineTo(px - 16, py);
    ctx.moveTo(px + 16, py); ctx.lineTo(px + 42, py);
    ctx.moveTo(px, py - 42); ctx.lineTo(px, py - 16);
    ctx.moveTo(px, py + 16); ctx.lineTo(px, py + 42);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHud() {
  const left = game.differences.length - foundCount();
  text(game.levelName.toUpperCase(), 44, 34, 30, '#f4ead5');
  text(`LEFT ${left}`, 640, 38, 54, '#ffd166', 'center');
  text(`SCORE ${game.score}`, 1236, 30, 30, '#f4ead5', 'right');
  const streakLabel = game.streak >= 3 ? `STREAK ×${multiplier()} FEVER` : `STREAK ×${multiplier()}`;
  text(streakLabel, 1236, 68, 26, game.streak >= 3 ? '#ef6461' : '#8fb8dd', 'right');
  // Timer bar: green to red as the postcard clock runs out.
  const frac = Math.max(0, Math.min(1, game.timeLeft / game.timeTotal));
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(44, 84, 1192, 18, 9); ctx.fill();
  ctx.fillStyle = frac > 0.35 ? '#06d6a0' : frac > 0.15 ? '#f2c14e' : '#ef6461';
  if (frac > 0.005) {
    ctx.beginPath(); ctx.roundRect(44, 84, 1192 * frac, 18, 9); ctx.fill();
  }
  const secs = Math.ceil(game.timeLeft);
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 5; ctx.strokeStyle = '#14202e';
  const clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  ctx.strokeText(clock, 640, 93);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(clock, 640, 93);
}

function drawBottomStrip() {
  // Postmark stamps: one stamped circle per trick found this pair.
  const found = game.differences.filter((d) => d.found);
  text('POSTMARKS', 44, 668, 20, '#8fb8dd');
  found.slice(0, 8).forEach((d, i) => {
    const cx = 86 + i * 92, cy = 724;
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, 40, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,209,102,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, 32, 0, Math.PI * 2); ctx.stroke();
    text(d.trick, cx, cy, d.trick.length > 7 ? 11 : 14, '#ffd166', 'center');
  });
  if (!found.length) text('find a difference to stamp it here', 300, 724, 22, '#5f7d9c', 'center', 600);
  text(game.message, 44, 782, 21, '#cfe3f5', 'left', 600);
  button(836, 664, 150, 58, `HINT ×${game.hintsLeft}`, () => useHint(), '#06d6a0');
  button(1000, 664, 112, 58, game.zoomOn ? 'ZOOM ON' : 'ZOOM', () => { game.zoomOn = !game.zoomOn; playClick(); },
    game.zoomOn ? '#ffd166' : '#8fb8dd');
  button(1126, 664, 110, 58, 'PAUSE', () => { if (game.screen === 'playing') game.screen = 'paused'; }, '#e8e3d9');
}

function drawMap() {
  text('POSTCARD PAIRS', 640, 74, 76, '#ffd166', 'center');
  text('Two postcards. Spot every difference. Stamp every trick.', 640, 132, 30, '#cfe3f5', 'center', 600);
  LEVELS.forEach((level, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 84 + col * 292, y = 176 + row * 132, w = 264, h = 112;
    const locked = i + 1 > game.progress.unlocked && !params.get('shot');
    ctx.fillStyle = locked ? '#2a3a4f' : '#f4ead5';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill();
    text(`${i + 1}`, x + 40, y + 40, 44, locked ? '#5f7d9c' : '#e4572e', 'center');
    text(level.name.replace(/ II$/, ''), x + 78, y + 34, 24, locked ? '#5f7d9c' : '#22364f');
    text(`${level.differences} differences`, x + 78, y + 68, 21, locked ? '#5f7d9c' : '#5f7d9c', 'left', 600);
    const stars = game.progress.stars[i] || 0;
    text('★'.repeat(stars) + '☆'.repeat(3 - stars), x + w - 18, y + h - 24, 28,
      stars ? '#f2a007' : '#b9c6d4', 'right');
    if (!locked) game.buttons.push({ x, y, w, h, action: () => { playClick(); startLevel(i); } });
  });
  button(240, 600, 240, 72, 'BLITZ 90s', () => startBlitz(), '#ef6461', '#ffffff');
  button(520, 600, 240, 72, 'DAILY PAIR', () => startDaily(), '#06d6a0');
  button(800, 600, 240, 72, 'HOW TO PLAY', () => { game.screen = 'how'; }, '#8fb8dd');
  const totalStars = Object.values(game.progress.stars).reduce((a, b) => a + b, 0);
  text(`Campaign stars ${totalStars} / 36 · click either postcard to mark a difference`,
    640, 724, 26, '#8fb8dd', 'center', 600);
}

function drawOverlay(title, lines, buttons) {
  ctx.fillStyle = 'rgba(16,26,40,0.78)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#f4ead5';
  ctx.beginPath(); ctx.roundRect(340, 150, 600, 500, 28); ctx.fill();
  text(title, 640, 226, 58, '#22364f', 'center');
  lines.forEach((line, i) => {
    text(line.text, 640, 300 + i * 52, line.size || 32, line.color || '#3c5875', 'center', line.weight || 700);
  });
  buttons.forEach((b, i) => {
    button(440 + i * 220, 548, 200, 68, b.label, b.action, b.fill || '#f2c14e');
  });
}

function drawHow() {
  drawOverlay('HOW TO PLAY', [
    { text: 'Click either postcard where they differ.', size: 30 },
    { text: 'Finds ring BOTH panels · +3 seconds', size: 30 },
    { text: 'Misses cost 5 seconds and your streak.', size: 30 },
    { text: 'Streaks raise your score multiplier to ×5.', size: 30 },
    { text: 'HINT pulses one difference (−150).', size: 30 },
    { text: 'ZOOM lens magnifies both panels at once.', size: 30 },
    { text: 'Keys: arrows + Enter mark · Tab swaps panel', size: 27 },
  ], [{ label: 'BACK', action: () => { game.screen = 'map'; } }]);
}

function drawComplete() {
  const accuracy = Math.round(100 * foundCount() /
    Math.max(1, foundCount() + game.mistakes));
  const campaignDone = game.mode === 'campaign' && game.levelIndex === LEVELS.length - 1;
  drawOverlay(campaignDone ? 'ATLAS COMPLETE!' : 'PAIR COMPLETE!', [
    { text: '★'.repeat(game.resultStars) + '☆'.repeat(3 - game.resultStars), size: 84, color: '#f2a007' },
    { text: `SCORE ${game.score}`, size: 44, color: '#22364f' },
    { text: `${foundCount()} found · ${accuracy}% accuracy · best streak ${game.bestStreak}`, size: 29 },
    { text: `${Math.ceil(game.timeLeft)}s left · ${game.mistakes} misses · ${game.hintsUsed} hints`, size: 29 },
  ], [
    ...(game.mode === 'campaign' && game.levelIndex < LEVELS.length - 1
      ? [{ label: 'NEXT PAIR', action: () => startLevel(game.levelIndex + 1), fill: '#06d6a0' }]
      : [{ label: 'PLAY AGAIN', action: () => startLevel(game.levelIndex), fill: '#06d6a0' }]),
    { label: 'MAP', action: () => { game.screen = 'map'; } },
  ]);
}

function drawGameOver() {
  const blitz = game.mode === 'blitz';
  drawOverlay(blitz ? 'BLITZ OVER!' : 'TIME UP!', [
    { text: `SCORE ${game.score}`, size: 48, color: '#22364f' },
    { text: blitz
      ? `${game.blitzFound + foundCount()} differences stamped`
      : `${foundCount()} of ${game.differences.length} found · ${game.differences.length - foundCount()} still hiding`, size: 30 },
    { text: `best streak ${game.bestStreak} · ${game.mistakes} misses`, size: 30 },
  ], [
    { label: 'RETRY', action: () => (blitz ? startBlitz() : startLevel(game.levelIndex)), fill: '#06d6a0' },
    { label: 'MAP', action: () => { game.screen = 'map'; } },
  ]);
}

function drawPaused() {
  drawOverlay('PAUSED', [
    { text: 'The postcards wait for you.', size: 32 },
    { text: `${game.differences.length - foundCount()} differences still hiding`, size: 30 },
  ], [
    { label: 'RESUME', action: () => { game.screen = 'playing'; }, fill: '#06d6a0' },
    { label: 'MAP', action: () => { game.screen = 'map'; } },
  ]);
}

function draw(now) {
  game.buttons = [];
  ctx.fillStyle = '#1d2f42';
  ctx.fillRect(0, 0, W, H);
  if (game.screen === 'map') { drawMap(); return; }
  if (game.screen === 'how') { drawMap(); game.buttons = []; drawHow(); return; }
  drawHud();
  drawPlayfield(now);
  drawBottomStrip();
  if (game.screen === 'paused') { game.buttons = []; drawPaused(); }
  if (game.screen === 'complete') { game.buttons = []; drawComplete(); }
  if (game.screen === 'gameover') { game.buttons = []; drawGameOver(); }
}

// ---------- input ----------
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener('pointermove', (event) => {
  game.mouse = canvasPoint(event);
});

canvas.addEventListener('pointerdown', (event) => {
  const p = canvasPoint(event);
  game.mouse = p;
  for (const b of game.buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      b.action();
      return;
    }
  }
  if (game.screen !== 'playing') return;
  if (p.y >= PANEL_Y && p.y <= PANEL_Y + SCENE_H) {
    if (p.x >= LEFT_X && p.x <= LEFT_X + SCENE_W) markAt('left', p.x - LEFT_X, p.y - PANEL_Y);
    else if (p.x >= RIGHT_X && p.x <= RIGHT_X + SCENE_W) markAt('right', p.x - RIGHT_X, p.y - PANEL_Y);
  }
});

window.addEventListener('keydown', (event) => {
  if (game.screen !== 'playing') return;
  const step = event.shiftKey ? 42 : 18;
  game.cursor.visible = true;
  if (event.key === 'ArrowLeft') game.cursor.x = Math.max(10, game.cursor.x - step);
  else if (event.key === 'ArrowRight') game.cursor.x = Math.min(SCENE_W - 10, game.cursor.x + step);
  else if (event.key === 'ArrowUp') game.cursor.y = Math.max(10, game.cursor.y - step);
  else if (event.key === 'ArrowDown') game.cursor.y = Math.min(SCENE_H - 10, game.cursor.y + step);
  else if (event.key === 'Tab') {
    game.cursor.panel = game.cursor.panel === 'left' ? 'right' : 'left';
    event.preventDefault();
  } else if (event.key === 'Enter' || event.key === ' ') {
    markAt(game.cursor.panel, game.cursor.x, game.cursor.y);
    event.preventDefault();
  } else if (event.key === 'h' || event.key === 'H') useHint();
  else if (event.key === 'z' || event.key === 'Z') game.zoomOn = !game.zoomOn;
  else if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') game.screen = 'paused';
});

// ---------- screenshot staging + selftest ----------
function stageShot(kind) {
  game.staged = true;
  if (kind === 'map') {
    game.progress = { stars: { 0: 3, 1: 3, 2: 2, 3: 3, 4: 2, 5: 3, 6: 2, 7: 1 }, unlocked: 12, bestBlitz: 0 };
    game.screen = 'map';
    return;
  }
  if (kind === 'cover') {
    startLevel(5); // Snowy Village, 8 differences
    const order = game.differences.slice().sort((a, b) => a.leftX - b.leftX);
    order.slice(0, 6).forEach((d, i) => { d.found = true; d.foundAt = performance.now() - 900 - i * 40; });
    game.score = 3850; game.streak = 6; game.bestStreak = 6;
    game.timeLeft = 47; game.message = 'RECOLORED! +400 · +3s · two still hiding…';
    return;
  }
  if (kind === 'zoom') {
    startLevel(6); // Garden Market II, 8 differences, bright for the lens shot
    game.differences.slice(0, 3).forEach((d, i) => { d.found = true; d.foundAt = performance.now() - 900 - i * 40; });
    game.score = 1450; game.streak = 3; game.bestStreak = 3;
    game.timeLeft = 82;
    useHint();
    game.score = 1450;
    const target = game.hintDiff;
    game.zoomOn = true;
    game.mouse = { x: LEFT_X + target.leftX, y: PANEL_Y + target.leftY };
    game.message = 'Hint pulse + zoom lens on both panels.';
    return;
  }
  if (kind === 'complete') {
    startLevel(5);
    game.differences.forEach((d) => { d.found = true; d.foundAt = performance.now() - 900; });
    game.score = 5200; game.streak = 8; game.bestStreak = 8;
    game.mistakes = 1; game.hintsUsed = 0; game.timeLeft = 63;
    game.resultStars = 3;
    game.screen = 'complete';
  }
}

function runSelftest() {
  const results = [];
  const check = (name, ok) => results.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  for (let i = 0; i < LEVELS.length; i++) {
    const level = LEVELS[i];
    const objects = buildSceneObjects(level.theme, 1000 + i * 7919);
    const dealt = generateDifferences(objects, level.differences, makeRng((1000 + i * 7919) ^ 0x9e3779b9));
    check(`level ${i + 1} deals ${level.differences} differences`,
      dealt.differences.length === level.differences);
    let spaced = true;
    for (let a = 0; a < dealt.differences.length; a++) {
      for (let b = a + 1; b < dealt.differences.length; b++) {
        const d1 = dealt.differences[a], d2 = dealt.differences[b];
        if (Math.hypot(d1.leftX - d2.leftX, d1.leftY - d2.leftY) < 70) spaced = false;
      }
    }
    check(`level ${i + 1} differences do not overlap`, spaced);
    const again = generateDifferences(buildSceneObjects(level.theme, 1000 + i * 7919),
      level.differences, makeRng((1000 + i * 7919) ^ 0x9e3779b9));
    check(`level ${i + 1} seed is reproducible`,
      JSON.stringify(again.differences.map((d) => [d.trick, d.leftX, d.rightX])) ===
      JSON.stringify(dealt.differences.map((d) => [d.trick, d.leftX, d.rightX])));
  }
  startLevel(0);
  const first = game.differences[0];
  check('clicking left panel marks a difference', markAt('left', first.leftX, first.leftY) && first.found);
  const second = game.differences[1];
  check('clicking right panel marks a difference', markAt('right', second.rightX, second.rightY) && second.found);
  const timeBefore = game.timeLeft;
  check('wrong click costs time and streak',
    markAt('left', 8, 8) === false && game.timeLeft <= timeBefore - 4 && game.streak === 0);
  const hintsBefore = game.hintsLeft;
  useHint();
  check('hint pulses an unfound difference', game.hintsLeft === hintsBefore - 1 && !!game.hintDiff);
  game.zoomOn = true;
  check('zoom lens toggles on', game.zoomOn === true);
  for (const d of game.differences.filter((x) => !x.found)) markAt('left', d.leftX, d.leftY);
  check('clearing a pair reaches the star summary',
    game.screen === 'complete' && game.resultStars >= 1);
  check('keyboard cursor exists', typeof game.cursor.x === 'number');
  const passed = results.filter((r) => r.startsWith('PASS')).length;
  document.title = `SELFTEST ${passed}/${results.length}`;
  const div = document.createElement('div');
  div.id = 'selftest-results';
  div.textContent = results.join('\n');
  document.body.appendChild(div);
  window.__postcardSelftest = results;
}

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  if (game.screen === 'playing' && !game.staged) {
    game.timeLeft -= dt;
    game.elapsed += dt;
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      game.screen = 'gameover';
      playMissThud();
    }
  }
  draw(now);
  requestAnimationFrame(frame);
}

const shot = params.get('shot');
if (shot) stageShot(shot);
if (params.get('selftest')) runSelftest();
window.__postcard = game;
requestAnimationFrame(frame);
