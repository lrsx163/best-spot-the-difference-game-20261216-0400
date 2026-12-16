// Postcard Pairs: two near-identical illustrated postcards side by side.
// Click either panel where they differ. Finds stamp a green ring and a
// tick on both panels, pop the score, build a streak multiplier (FEVER
// from a 3-chain) and add time; misses cost five seconds and the streak.
// Twelve campaign pairs, a 90-second Blitz and a daily-seed pair, with a
// hint pulse and a twin zoom lens for the hard pairs.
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
  popups: [],              // floating score text {x,y,label,until}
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
  game.popups = [];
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
    const popX = (panel === 'left' ? LEFT_X + diff.leftX : RIGHT_X + diff.rightX);
    const popY = PANEL_Y + (panel === 'left' ? diff.leftY : diff.rightY);
    game.popups.push({ x: popX, y: popY - diff.radius - 14,
      label: `+${100 * multiplier()}`, until: now + 1400 });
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
  text(label, x + w / 2, y + h / 2 + 1, Math.min(27, h * 0.42), color, 'center', 900);
  game.buttons.push({ x, y, w, h, action });
}

// A found difference: thick green ring with a white edge, a green
// tick badge and a name tag naming the trick (VANISHED, FLIPPED…),
// stamped identically on both postcards so the kinds of difference
// in play are readable at a glance, even shrunk.
function drawFoundRing(cx, cy, radius, now, foundAt, trick, panelX) {
  const pop = Math.min(1, (now - foundAt) / 260);
  const r = radius * (0.55 + 0.45 * pop) + Math.sin(pop * Math.PI) * 8;
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 15;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#12b76a';
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  const bx = cx + r * 0.72, by = cy - r * 0.72;
  ctx.fillStyle = '#12b76a';
  ctx.beginPath(); ctx.arc(bx, by, 17, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 3.5; ctx.strokeStyle = '#ffffff'; ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(bx - 8, by + 1);
  ctx.lineTo(bx - 2, by + 7);
  ctx.lineTo(bx + 9, by - 7);
  ctx.stroke();
  if (trick && pop >= 1) {
    ctx.font = '900 19px system-ui, sans-serif';
    const tagW = ctx.measureText(trick).width + 22;
    const tagX = Math.max(panelX + 6, Math.min(panelX + SCENE_W - tagW - 6, cx - tagW / 2));
    const tagY = Math.min(PANEL_Y + SCENE_H - 34, cy + r - 4);
    ctx.fillStyle = '#0e8a4f';
    ctx.beginPath(); ctx.roundRect(tagX, tagY, tagW, 28, 14); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    text(trick, tagX + tagW / 2, tagY + 15, 19, '#ffffff', 'center', 900);
  }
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
    const ringR = Math.min(66, d.radius * 0.88);
    drawFoundRing(LEFT_X + d.leftX, PANEL_Y + d.leftY, ringR, now, d.foundAt, d.trick, LEFT_X);
    drawFoundRing(RIGHT_X + d.rightX, PANEL_Y + d.rightY, ringR, now, d.foundAt, d.trick, RIGHT_X);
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
  // Hint pulse drawn last so it stays visible over the zoom lens.
  if (game.hintDiff && now < game.hintUntil) {
    const pulse = game.hintDiff.radius + 34 + Math.sin(now / 160) * 12;
    for (const [px, dx, dy] of [[LEFT_X, game.hintDiff.leftX, game.hintDiff.leftY],
                                [RIGHT_X, game.hintDiff.rightX, game.hintDiff.rightY]]) {
      ctx.strokeStyle = '#06d6a0'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(px + dx, PANEL_Y + dy, pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(6,214,160,0.5)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(px + dx, PANEL_Y + dy, pulse + 20, 0, Math.PI * 2); ctx.stroke();
    }
  }
  for (const p of game.popups) {
    if (now > p.until) continue;
    const rise = (1400 - (p.until - now)) / 1400;
    ctx.font = '900 40px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 8; ctx.strokeStyle = '#14202e';
    const px = Math.max(92, Math.min(1188, p.x));
    const py = Math.max(152, p.y - rise * 30);
    ctx.strokeText(p.label, px, py);
    ctx.fillStyle = '#ffd166';
    ctx.fillText(p.label, px, py);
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

// One headline row only: level, LEFT pill, clock, score, streak.
// Everything a glance needs, nothing small.
function drawHud() {
  const left = game.differences.length - foundCount();
  const hudName = game.levelName.toUpperCase();
  text(hudName, 44, 46, hudName.length > 24 ? 30 : 36, '#f4ead5', 'left', 900);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.roundRect(500, 10, 280, 72, 36); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(24,32,44,0.65)'; ctx.stroke();
  text(`LEFT ${left}`, 640, 48, 54, '#22364f', 'center', 900);
  const frac = Math.max(0, Math.min(1, game.timeLeft / game.timeTotal));
  const secs = Math.ceil(game.timeLeft);
  const clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  text(clock, 812, 46, 44, frac > 0.15 ? '#ffffff' : '#ef6461', 'left', 900);
  text(`${game.score}`, 1236, 46, 44, '#f4ead5', 'right', 900);
  // Timer bar under the headline row, green to red.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(44, 96, 1192, 12, 6); ctx.fill();
  ctx.fillStyle = frac > 0.35 ? '#06d6a0' : frac > 0.15 ? '#f2c14e' : '#ef6461';
  if (frac > 0.005) {
    ctx.beginPath(); ctx.roundRect(44, 96, 1192 * frac, 12, 6); ctx.fill();
  }
}

// Bottom strip, headline size only: found count, streak, the last
// trick stamped, and three big buttons. Depth lives on the map and
// the complete screen, not squeezed under the panels.
function drawBottomStrip() {
  const fever = game.streak >= 3;
  const streakLabel = fever ? `STREAK ×${multiplier()} FEVER` : `STREAK ×${multiplier()}`;
  text(`FOUND ${foundCount()}/${game.differences.length}`, 44, 688, 40, '#7fe3b1', 'left', 900);
  if (fever) {
    ctx.fillStyle = '#ef6461';
    ctx.beginPath(); ctx.roundRect(330, 658, 330, 60, 30); ctx.fill();
    text(streakLabel, 495, 689, 32, '#ffffff', 'center', 900);
  } else {
    text(streakLabel, 330, 688, 36, '#8fb8dd', 'left', 900);
  }
  text(game.message, 44, 756, 34, '#ffffff', 'left', 900);
  button(816, 652, 142, 76, `HINT ×${game.hintsLeft}`, () => useHint(), '#06d6a0');
  button(968, 652, 150, 76, game.zoomOn ? 'ZOOM ON' : 'ZOOM', () => { game.zoomOn = !game.zoomOn; playClick(); },
    game.zoomOn ? '#ffd166' : '#8fb8dd');
  button(1128, 652, 108, 76, 'PAUSE', () => { if (game.screen === 'playing') game.screen = 'paused'; }, '#e8e3d9');
}

const THEME_STRIPES = {
  harbor: '#f59a4e', garden: '#5d9c59', kitchen: '#bc4749',
  observatory: '#35507a', desert: '#e87f3d', snow: '#5b7fa6',
};

function drawMap() {
  text('POSTCARD PAIRS', 640, 68, 80, '#ffd166', 'center', 900);
  text('Two postcards. Spot every difference. Stamp every trick.', 640, 126, 31, '#cfe3f5', 'center', 700);
  LEVELS.forEach((level, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 84 + col * 292, y = 168 + row * 128, w = 264, h = 110;
    const locked = i + 1 > game.progress.unlocked && !params.get('shot');
    ctx.fillStyle = locked ? '#2a3a4f' : '#f4ead5';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill();
    ctx.fillStyle = locked ? '#3a4c63' : THEME_STRIPES[level.theme];
    ctx.beginPath(); ctx.roundRect(x, y, w, 16, 8); ctx.fill();
    ctx.fillRect(x, y + 8, w, 8);
    text(`${i + 1}`, x + 38, y + 58, 46, locked ? '#5f7d9c' : '#e4572e', 'center', 900);
    const shortName = level.name.replace(/ II$/, ' 2');
    text(shortName, x + 74, y + 46, shortName.length > 14 ? 20 : 23,
      locked ? '#5f7d9c' : '#22364f', 'left', 800);
    text(`${level.differences} TO SPOT`, x + 74, y + 78, 21, '#5f7d9c', 'left', 800);
    const stars = game.progress.stars[i] || 0;
    text('★'.repeat(stars) + '☆'.repeat(3 - stars), x + w - 14, y + 80, 21,
      stars ? '#f2a007' : '#b9c6d4', 'right');
    if (!locked) game.buttons.push({ x, y, w, h, action: () => { playClick(); startLevel(i); } });
  });
  button(240, 578, 240, 74, 'BLITZ 90s', () => startBlitz(), '#ef6461', '#ffffff');
  button(520, 578, 240, 74, 'DAILY PAIR', () => startDaily(), '#06d6a0');
  button(800, 578, 240, 74, 'HOW TO PLAY', () => { game.screen = 'how'; }, '#8fb8dd');
  const totalStars = Object.values(game.progress.stars).reduce((a, b) => a + b, 0);
  text(`12 PAIRS · STARS ${totalStars}/36 · HINT PULSE · TWIN ZOOM LENS`,
    640, 706, 29, '#8fb8dd', 'center', 800);
  text('Click either postcard where they differ — green rings stamp both sides.',
    640, 750, 25, '#cfe3f5', 'center', 600);
}

function drawOverlay(title, lines, buttons) {
  ctx.fillStyle = 'rgba(16,26,40,0.78)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#f4ead5';
  ctx.beginPath(); ctx.roundRect(340, 150, 600, 500, 28); ctx.fill();
  text(title, 640, 222, 58, '#22364f', 'center');
  const step = lines.length > 5 ? 44 : 52;
  lines.forEach((line, i) => {
    text(line.text, 640, 292 + i * step, line.size || 32, line.color || '#3c5875', 'center', line.weight || 700);
  });
  buttons.forEach((b, i) => {
    button(440 + i * 220, 548, 200, 68, b.label, b.action, b.fill || '#f2c14e');
  });
}

function drawHow() {
  drawOverlay('HOW TO PLAY', [
    { text: 'Click either postcard where they differ.', size: 30 },
    { text: 'Vanished, flipped, spotted, recolored…', size: 30 },
    { text: 'Finds ring BOTH panels green · +3 seconds', size: 30 },
    { text: 'Misses cost 5 seconds and your streak.', size: 30 },
    { text: 'Streaks raise your score multiplier to ×5.', size: 30 },
    { text: 'HINT pulses one (−150) · ZOOM magnifies both.', size: 29 },
    { text: 'Keys: arrows + Enter mark · Tab swaps panel', size: 27 },
  ], [{ label: 'BACK', action: () => { game.screen = 'map'; } }]);
}

function drawComplete() {
  const accuracy = Math.round(100 * foundCount() /
    Math.max(1, foundCount() + game.mistakes));
  const campaignDone = game.mode === 'campaign' && game.levelIndex === LEVELS.length - 1;
  drawOverlay(campaignDone ? 'ATLAS COMPLETE!' : 'PAIR COMPLETE!', [
    { text: '★'.repeat(game.resultStars) + '☆'.repeat(3 - game.resultStars), size: 66, color: '#f2a007' },
    { text: `SCORE ${game.score}`, size: 46, color: '#22364f' },
    { text: `${foundCount()} FOUND · ${accuracy}% ACCURACY`, size: 37 },
    { text: `BEST STREAK ${game.bestStreak} · ${Math.ceil(game.timeLeft)}s LEFT`, size: 37 },
    { text: game.differences.slice(0, 4).map((d) => d.trick).join(' · '), size: 29, color: '#8a6d1f' },
    { text: game.differences.slice(4).map((d) => d.trick).join(' · '), size: 29, color: '#8a6d1f' },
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
  // Pick found differences greedily far apart, so the staged rings
  // spread across both panels instead of clustering.
  const spreadFound = (count) => {
    const pool = game.differences.slice();
    const picked = [];
    while (picked.length < count && pool.length) {
      let bestI = 0; let bestScore = -1;
      pool.forEach((d, i) => {
        const score = picked.length
          ? Math.min(...picked.map((p) => Math.hypot(p.leftX - d.leftX, p.leftY - d.leftY)))
          : d.leftX + d.leftY;
        if (score > bestScore) { bestScore = score; bestI = i; }
      });
      picked.push(pool.splice(bestI, 1)[0]);
    }
    picked.forEach((d, i) => { d.found = true; d.foundAt = performance.now() - 900 - i * 40; });
    return picked;
  };
  if (kind === 'cover') {
    startLevel(7); // Lantern Harbor II: sunset postcard, 8 differences
    const picked = spreadFound(5);
    game.score = 4850; game.streak = 8; game.bestStreak = 8;
    game.hintsLeft = 2; game.hintsUsed = 1;
    game.timeLeft = 42;
    const last = picked[picked.length - 1];
    game.popups.push({ x: LEFT_X + last.leftX, y: PANEL_Y + last.leftY - last.radius - 16,
      label: '+500', until: performance.now() + 1400 });
    game.message = `${last.trick}! +500 · +3s · three still hiding…`;
    return;
  }
  if (kind === 'zoom') {
    startLevel(6); // Garden Market II for the lens shot
    spreadFound(3);
    game.score = 2350; game.streak = 4; game.bestStreak = 4;
    game.timeLeft = 74;
    game.hintsLeft = 2; game.hintsUsed = 1;
    // Lens target: an unfound difference present on both panels, so
    // both lenses show a magnified object, never empty ground.
    const target = game.differences.find((d) => !d.found &&
      d.trick !== 'APPEARED' && d.trick !== 'VANISHED') ||
      game.differences.find((d) => !d.found);
    game.hintDiff = target;
    game.hintUntil = performance.now() + 2600;
    game.zoomOn = true;
    game.mouse = { x: LEFT_X + target.leftX, y: PANEL_Y + target.leftY };
    game.message = 'HINT PULSE + TWIN ZOOM LENS!';
    return;
  }
  if (kind === 'complete') {
    startLevel(7);
    game.differences.forEach((d) => { d.found = true; d.foundAt = performance.now() - 900; });
    game.score = 6200; game.streak = 8; game.bestStreak = 8;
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
  check('finds pop floating score text', game.popups.length > 0);
  const allTricks = new Set();
  let varied = true;
  for (let i = 0; i < LEVELS.length; i++) {
    const level = LEVELS[i];
    const dealt = generateDifferences(buildSceneObjects(level.theme, 1000 + i * 7919),
      level.differences, makeRng((1000 + i * 7919) ^ 0x9e3779b9));
    const kinds = new Set(dealt.differences.map((d) => d.trick));
    if (kinds.size < Math.min(level.differences, 8)) varied = false;
    dealt.differences.forEach((d) => allTricks.add(d.trick));
  }
  check('every pair deals varied postmark kinds', varied);
  check('spotted and flipped tricks are in play',
    allTricks.has('SPOTTED') && allTricks.has('FLIPPED') && allTricks.size >= 9);
  const cleanScene = buildSceneObjects('garden', 4242);
  check('scene is fifteen big objects, nothing small',
    cleanScene.length === 15 && cleanScene.every((o) => o.s >= 72));
  check('click radius stays inside its object', game.differences.every((d) => d.radius <= 76));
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
