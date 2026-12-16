// Six illustrated places, drawn clean: twelve BIG objects per postcard
// in three depth rows (sky, middle, front), nothing else competing for
// the eye. Every difference is a semantic change to one of those real
// objects: it vanishes, appears, changes colour, moves, grows, tilts,
// gains stripes or spots, flips mirror-wise or loses its shadow.
// Fewer, larger objects keep both panels instantly comparable, even
// when the pair is shrunk to thumbnail size. No pixel noise, ever.
import { makeRng, rngRange, rngPick } from './rng.js';

export const SCENE_W = 560;
export const SCENE_H = 520;

export const THEMES = {
  harbor: {
    skyTop: '#274b7a', skyBottom: '#f7b267', ground: '#17617a', groundLine: '#bfe8e2',
    silhouette: '#1d3a5f', accent: '#ffd166',
    sky: ['moon', 'cloud', 'star', 'balloon'],
    middle: ['lighthouse', 'house', 'boat', 'house'],
    front: ['lantern', 'cat', 'barrel', 'flower'],
    colors: ['#e4572e', '#f2c14e', '#4ea5d9', '#e8e3d9', '#7fb069', '#ef6461'],
  },
  garden: {
    skyTop: '#57b8e6', skyBottom: '#e6f5c8', ground: '#57a04b', groundLine: '#2f5c2e',
    silhouette: '#3c6e47', accent: '#ef6461',
    sky: ['sun', 'cloud', 'bird', 'balloon'],
    middle: ['tree', 'stall', 'house', 'tree'],
    front: ['flower', 'cat', 'mushroom', 'crate'],
    colors: ['#e4572e', '#f2c14e', '#ef6461', '#9b5de5', '#f15bb5', '#00bbf9'],
  },
  kitchen: {
    skyTop: '#f2c184', skyBottom: '#f9e8c9', ground: '#a57147', groundLine: '#6b4226',
    silhouette: '#c99a63', accent: '#bc4749',
    sky: ['window', 'clock', 'lamp', 'flag'],
    middle: ['shelf', 'stove', 'table', 'chair'],
    front: ['kettle', 'cat', 'flower', 'barrel'],
    colors: ['#bc4749', '#386641', '#f2cc8f', '#457b9d', '#e07a5f', '#81b29a'],
  },
  observatory: {
    skyTop: '#0d1a3d', skyBottom: '#35548c', ground: '#263c66', groundLine: '#9fc6ea',
    silhouette: '#16264a', accent: '#ffd166',
    sky: ['moon', 'star', 'balloon', 'cloud'],
    middle: ['dome', 'pine', 'telescope', 'house'],
    front: ['lantern', 'cat', 'mushroom', 'crate'],
    colors: ['#ffd166', '#ef476f', '#06d6a0', '#e8e3d9', '#9b5de5', '#4ea5d9'],
  },
  desert: {
    skyTop: '#ec8a44', skyBottom: '#fbd38a', ground: '#e0a55c', groundLine: '#a05f28',
    silhouette: '#b96a38', accent: '#bc4749',
    sky: ['sun', 'balloon', 'bird', 'cloud'],
    middle: ['tent', 'cactus', 'camel', 'tent'],
    front: ['crate', 'cat', 'lantern', 'barrel'],
    colors: ['#bc4749', '#386641', '#f2cc8f', '#457b9d', '#e07a5f', '#7fb069'],
  },
  snow: {
    skyTop: '#42679a', skyBottom: '#cfe2f2', ground: '#e2eff8', groundLine: '#8fb4d4',
    silhouette: '#33506f', accent: '#d64545',
    sky: ['moon', 'cloud', 'balloon', 'star'],
    middle: ['house', 'pine', 'house', 'pine'],
    front: ['snowman', 'cat', 'lantern', 'crate'],
    colors: ['#d64545', '#f2c14e', '#3e7cb1', '#7fb069', '#ef6461', '#9b5de5'],
  },
};

// Big objects, wide spacing: one glance compares a whole row.
const ROWS = [
  { key: 'sky', y: 98, size: 92, spread: 10 },
  { key: 'middle', y: 282, size: 140, spread: 10 },
  { key: 'front', y: 448, size: 118, spread: 10 },
];

// Deal one scene: the same seed always deals the same twelve objects
// in the same places with the same colours, on both panels.
export function buildSceneObjects(themeName, seed) {
  const theme = THEMES[themeName];
  const rng = makeRng(seed);
  const objects = [];
  let id = 0;
  for (const row of ROWS) {
    const kinds = theme[row.key];
    kinds.forEach((kind, i) => {
      const slotX = 78 + (i * (SCENE_W - 156)) / Math.max(1, kinds.length - 1);
      objects.push({
        id: id++,
        kind,
        row: row.key,
        x: slotX + rngRange(rng, -row.spread, row.spread),
        y: row.y + rngRange(rng, -12, 12),
        s: row.size * rngRange(rng, 0.92, 1.08),
        c: rngPick(rng, theme.colors),
        c2: rngPick(rng, theme.colors),
        flip: rng() < 0.5 ? 1 : -1,
        tilt: 0,
        pattern: 'plain',
        shadow: row.key !== 'sky',
        hidden: false,
      });
    });
  }
  return objects;
}

export function cloneObjects(objects) {
  return objects.map((o) => ({ ...o }));
}
