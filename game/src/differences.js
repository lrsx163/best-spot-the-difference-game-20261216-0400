// The difference generator: pick well-spread objects and apply one named
// postmark trick to each on the right-hand postcard only. Tricks are big,
// fair and object-level, so a careful eye always can find them.
import { rngShuffle, rngPick } from './rng.js';
import { cloneObjects } from './scenes.js';

export const TRICKS = [
  'VANISHED', 'APPEARED', 'RECOLORED', 'MOVED', 'RESIZED',
  'TILTED', 'STRIPED', 'SPOTTED', 'FLIPPED', 'NO SHADOW',
];

// Kinds whose mirror image reads clearly at a glance; FLIPPED only ever
// lands on one of these, everything else falls back to SPOTTED.
const FLIPPABLE = new Set(['boat', 'cat', 'camel', 'kettle', 'flag', 'telescope', 'bird', 'chair']);

const RECOLORS = ['#e4572e', '#f2c14e', '#4ea5d9', '#7fb069', '#ef6461', '#9b5de5', '#00bbf9'];

function applyTrick(right, trick, rng) {
  if (trick === 'VANISHED') right.hidden = true;
  else if (trick === 'RECOLORED') {
    let next = rngPick(rng, RECOLORS);
    if (next === right.c) next = RECOLORS[(RECOLORS.indexOf(next) + 3) % RECOLORS.length];
    right.c = next;
  } else if (trick === 'MOVED') {
    right.x += right.x < 280 ? 56 : -56;
    right.y += right.row === 'sky' ? 24 : -20;
  } else if (trick === 'RESIZED') {
    right.s *= right.s > 80 ? 0.62 : 1.45;
  } else if (trick === 'TILTED') {
    right.tilt = 0.42;
  } else if (trick === 'STRIPED') {
    right.pattern = 'stripes';
  } else if (trick === 'SPOTTED') {
    right.pattern = 'spots';
  } else if (trick === 'FLIPPED') {
    right.flip = -(right.flip || 1);
  } else if (trick === 'NO SHADOW') {
    right.shadow = false;
  }
}

// Returns { left, right, differences } where each difference names its
// object, its trick and the click point on each panel.
export function generateDifferences(objects, count, rng) {
  const left = cloneObjects(objects);
  const right = cloneObjects(objects);
  const candidates = rngShuffle(rng, objects.filter((o) => o.s >= 44));
  const chosen = [];
  for (const cand of candidates) {
    if (chosen.length >= count) break;
    const tooClose = chosen.some((c) => Math.hypot(c.x - cand.x, c.y - cand.y) < 118);
    if (!tooClose) chosen.push(cand);
  }
  // If spacing starved us (busy late levels), top up with the rest.
  for (const cand of candidates) {
    if (chosen.length >= count) break;
    if (!chosen.includes(cand)) chosen.push(cand);
  }
  // Deal tricks so one pair shows as many different postmark kinds as
  // possible: prefer a trick not used yet on this pair and valid for
  // this object (shadows only off the ground rows, flips only where a
  // mirror image reads clearly).
  const trickBag = rngShuffle(rng, TRICKS.slice());
  const usedTricks = new Set();
  const trickValidFor = (trick, cand) =>
    !(trick === 'NO SHADOW' && cand.row === 'sky') &&
    !(trick === 'FLIPPED' && !FLIPPABLE.has(cand.kind));
  const differences = chosen.map((cand, i) => {
    let trick = trickBag.find((t) => !usedTricks.has(t) && trickValidFor(t, cand));
    if (!trick) trick = trickBag.find((t) => trickValidFor(t, cand)) || 'RECOLORED';
    usedTricks.add(trick);
    if (trick === 'APPEARED') {
      // The object exists only on the right postcard.
      left[cand.id].hidden = true;
    } else {
      applyTrick(right[cand.id], trick, rng);
    }
    const l = left[cand.id];
    const r = right[cand.id];
    return {
      id: i,
      objectId: cand.id,
      kind: cand.kind,
      trick,
      leftX: l.x, leftY: l.y,
      rightX: r.x, rightY: r.y,
      radius: Math.min(76, Math.max(52, cand.s * 0.55)),
      found: false,
      foundAt: 0,
    };
  });
  return { left, right, differences };
}

// Nearest unfound difference wins, so big neighbouring objects never
// steal each other's clicks.
export function differenceAt(differences, panel, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const d of differences) {
    if (d.found) continue;
    const cx = panel === 'left' ? d.leftX : d.rightX;
    const cy = panel === 'left' ? d.leftY : d.rightY;
    const dist = Math.hypot(x - cx, y - cy);
    if (dist <= d.radius && dist < bestDist) { best = d; bestDist = dist; }
  }
  return best;
}
