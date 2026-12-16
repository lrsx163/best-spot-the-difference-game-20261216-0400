// The campaign: twelve postcard pairs across six places, differences
// rising 5 to 10, plus a 90-second Blitz and a daily-seed pair.
export const LEVELS = [
  { theme: 'harbor',      name: 'Lantern Harbor',    differences: 5,  seconds: 150 },
  { theme: 'garden',      name: 'Garden Market',     differences: 5,  seconds: 150 },
  { theme: 'kitchen',     name: 'Cozy Kitchen',      differences: 6,  seconds: 150 },
  { theme: 'observatory', name: 'Night Observatory', differences: 6,  seconds: 145 },
  { theme: 'desert',      name: 'Desert Caravan',    differences: 7,  seconds: 145 },
  { theme: 'snow',        name: 'Snowy Village',     differences: 8,  seconds: 140 },
  { theme: 'garden',      name: 'Garden Market II',  differences: 8,  seconds: 135 },
  { theme: 'harbor',      name: 'Lantern Harbor II', differences: 8,  seconds: 135 },
  { theme: 'kitchen',     name: 'Cozy Kitchen II',   differences: 9,  seconds: 130 },
  { theme: 'desert',      name: 'Desert Caravan II', differences: 9,  seconds: 130 },
  { theme: 'observatory', name: 'Observatory II',    differences: 10, seconds: 125 },
  { theme: 'snow',        name: 'Snowy Village II',  differences: 10, seconds: 125 },
];

export function starsForResult(mistakes, hintsUsed, secondsLeft) {
  if (mistakes === 0 && hintsUsed === 0) return 3;
  if (mistakes <= 2 && hintsUsed <= 1 && secondsLeft > 10) return 2;
  return 1;
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem('postcard-pairs-progress');
    if (raw) return JSON.parse(raw);
  } catch (err) { /* storage may be unavailable; play without saving */ }
  return { stars: {}, unlocked: 1, bestBlitz: 0 };
}

export function saveProgress(progress) {
  try {
    localStorage.setItem('postcard-pairs-progress', JSON.stringify(progress));
  } catch (err) { /* storage may be unavailable; play without saving */ }
}
