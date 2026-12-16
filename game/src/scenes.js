// Six illustrated places. Each scene is a list of named objects in three
// depth rows (sky, middle, front) so every difference is a semantic change
// to a real object: it vanishes, appears, changes colour, moves, grows,
// tilts, gains stripes or loses its shadow. No pixel noise, ever.
import { makeRng, rngRange, rngPick } from './rng.js';

export const SCENE_W = 560;
export const SCENE_H = 520;

export const THEMES = {
  harbor: {
    skyTop: '#2b4a73', skyBottom: '#f2a65a', ground: '#1d5f6e', groundLine: '#e8f4f2',
    silhouette: '#22364f',
    sky: ['moon', 'cloud', 'bird', 'star', 'balloon'],
    middle: ['lighthouse', 'house', 'boat', 'house', 'boat'],
    front: ['lantern', 'crate', 'cat', 'barrel', 'lantern', 'flower'],
    colors: ['#e4572e', '#f2c14e', '#4ea5d9', '#e8e3d9', '#7fb069', '#ef6461'],
  },
  garden: {
    skyTop: '#7ec8e3', skyBottom: '#eaf6d8', ground: '#5d9c59', groundLine: '#3e7040',
    silhouette: '#4a7c59',
    sky: ['sun', 'cloud', 'bird', 'balloon', 'cloud'],
    middle: ['stall', 'tree', 'stall', 'house', 'tree'],
    front: ['flower', 'crate', 'cat', 'mushroom', 'flower', 'barrel'],
    colors: ['#e4572e', '#f2c14e', '#ef6461', '#9b5de5', '#f15bb5', '#00bbf9'],
  },
  kitchen: {
    skyTop: '#f7d9b0', skyBottom: '#f3e5cf', ground: '#b08968', groundLine: '#7f5539',
    silhouette: '#d9b48f',
    sky: ['window', 'clock', 'lamp', 'window', 'flag'],
    middle: ['shelf', 'stove', 'table', 'shelf', 'chair'],
    front: ['kettle', 'cat', 'crate', 'flower', 'mushroom', 'barrel'],
    colors: ['#bc4749', '#386641', '#f2cc8f', '#457b9d', '#e07a5f', '#81b29a'],
  },
  observatory: {
    skyTop: '#101b3c', skyBottom: '#35507a', ground: '#2a3a5f', groundLine: '#8fb8dd',
    silhouette: '#1a2745',
    sky: ['moon', 'star', 'star', 'cloud', 'balloon'],
    middle: ['dome', 'pine', 'house', 'telescope', 'pine'],
    front: ['lantern', 'cat', 'crate', 'mushroom', 'flower', 'barrel'],
    colors: ['#ffd166', '#ef476f', '#06d6a0', '#e8e3d9', '#9b5de5', '#4ea5d9'],
  },
  desert: {
    skyTop: '#f4a259', skyBottom: '#f7d08a', ground: '#e0aa6e', groundLine: '#bc7a3f',
    silhouette: '#c97b4a',
    sky: ['sun', 'cloud', 'bird', 'balloon', 'star'],
    middle: ['tent', 'cactus', 'tent', 'camel', 'cactus'],
    front: ['crate', 'lantern', 'cat', 'barrel', 'flower', 'mushroom'],
    colors: ['#bc4749', '#386641', '#f2cc8f', '#457b9d', '#e07a5f', '#7fb069'],
  },
  snow: {
    skyTop: '#5b7fa6', skyBottom: '#dbe9f4', ground: '#eef4f8', groundLine: '#b9d2e4',
    silhouette: '#47617e',
    sky: ['moon', 'cloud', 'star', 'bird', 'balloon'],
    middle: ['house', 'pine', 'house', 'pine', 'house'],
    front: ['snowman', 'lantern', 'cat', 'crate', 'flower', 'barrel'],
    colors: ['#d64545', '#f2c14e', '#3e7cb1', '#7fb069', '#ef6461', '#9b5de5'],
  },
};

const ROWS = [
  { key: 'sky', y: 78, size: 52, spread: 22 },
  { key: 'middle', y: 262, size: 112, spread: 26 },
  { key: 'front', y: 438, size: 84, spread: 24 },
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
