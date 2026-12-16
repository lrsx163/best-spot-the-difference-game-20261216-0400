// Six illustrated places. Each scene is a list of named objects in three
// depth rows (sky, middle, front) so every difference is a semantic change
// to a real object: it vanishes, appears, changes colour, moves, grows,
// tilts, gains stripes or spots, flips mirror-wise or loses its shadow.
// Objects are big and bold so a pair stays readable at contact-sheet size.
// No pixel noise, ever.
import { makeRng, rngRange, rngPick } from './rng.js';

export const SCENE_W = 560;
export const SCENE_H = 520;

export const THEMES = {
  harbor: {
    skyTop: '#1f3a63', skyBottom: '#f59a4e', ground: '#14586b', groundLine: '#bfe8e2',
    silhouette: '#1a2c47', accent: '#ffd166',
    sky: ['moon', 'cloud', 'bird', 'star', 'balloon'],
    middle: ['lighthouse', 'house', 'boat', 'house', 'boat'],
    front: ['lantern', 'crate', 'cat', 'barrel', 'lantern', 'flower'],
    colors: ['#e4572e', '#f2c14e', '#4ea5d9', '#e8e3d9', '#7fb069', '#ef6461'],
  },
  garden: {
    skyTop: '#4fb3dd', skyBottom: '#dff3c2', ground: '#4c8a45', groundLine: '#2f5c2e',
    silhouette: '#3c6e47', accent: '#ef6461',
    sky: ['sun', 'cloud', 'bird', 'balloon', 'cloud'],
    middle: ['stall', 'tree', 'stall', 'house', 'tree'],
    front: ['flower', 'crate', 'cat', 'mushroom', 'flower', 'barrel'],
    colors: ['#e4572e', '#f2c14e', '#ef6461', '#9b5de5', '#f15bb5', '#00bbf9'],
  },
  kitchen: {
    skyTop: '#f0bd7e', skyBottom: '#f7e3c2', ground: '#9a6b45', groundLine: '#6b4226',
    silhouette: '#c99a63', accent: '#bc4749',
    sky: ['window', 'clock', 'lamp', 'window', 'flag'],
    middle: ['shelf', 'stove', 'table', 'shelf', 'chair'],
    front: ['kettle', 'cat', 'crate', 'flower', 'mushroom', 'barrel'],
    colors: ['#bc4749', '#386641', '#f2cc8f', '#457b9d', '#e07a5f', '#81b29a'],
  },
  observatory: {
    skyTop: '#0a1430', skyBottom: '#2c4a7d', ground: '#22345c', groundLine: '#9fc6ea',
    silhouette: '#14223f', accent: '#ffd166',
    sky: ['moon', 'star', 'star', 'cloud', 'balloon'],
    middle: ['dome', 'pine', 'house', 'telescope', 'pine'],
    front: ['lantern', 'cat', 'crate', 'mushroom', 'flower', 'barrel'],
    colors: ['#ffd166', '#ef476f', '#06d6a0', '#e8e3d9', '#9b5de5', '#4ea5d9'],
  },
  desert: {
    skyTop: '#e87f3d', skyBottom: '#f9cf7d', ground: '#d99a55', groundLine: '#a05f28',
    silhouette: '#b96a38', accent: '#bc4749',
    sky: ['sun', 'cloud', 'bird', 'balloon', 'star'],
    middle: ['tent', 'cactus', 'tent', 'camel', 'cactus'],
    front: ['crate', 'lantern', 'cat', 'barrel', 'flower', 'mushroom'],
    colors: ['#bc4749', '#386641', '#f2cc8f', '#457b9d', '#e07a5f', '#7fb069'],
  },
  snow: {
    skyTop: '#3a5f8c', skyBottom: '#c3d9ec', ground: '#dcebf5', groundLine: '#8fb4d4',
    silhouette: '#33506f', accent: '#d64545',
    sky: ['moon', 'cloud', 'star', 'bird', 'balloon'],
    middle: ['house', 'pine', 'house', 'pine', 'house'],
    front: ['snowman', 'lantern', 'cat', 'crate', 'flower', 'barrel'],
    colors: ['#d64545', '#f2c14e', '#3e7cb1', '#7fb069', '#ef6461', '#9b5de5'],
  },
};

const ROWS = [
  { key: 'sky', y: 92, size: 66, spread: 16 },
  { key: 'middle', y: 272, size: 128, spread: 18 },
  { key: 'front', y: 442, size: 96, spread: 16 },
];

// Deal one scene: the same seed always deals the same objects in the
// same places with the same colours, on both panels.
export function buildSceneObjects(themeName, seed) {
  const theme = THEMES[themeName];
  const rng = makeRng(seed);
  const objects = [];
  let id = 0;
  for (const row of ROWS) {
    const kinds = theme[row.key];
    kinds.forEach((kind, i) => {
      const slotX = 62 + (i * (SCENE_W - 124)) / Math.max(1, kinds.length - 1);
      objects.push({
        id: id++,
        kind,
        row: row.key,
        x: slotX + rngRange(rng, -row.spread, row.spread),
        y: row.y + rngRange(rng, -18, 18),
        s: row.size * rngRange(rng, 0.85, 1.15),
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
