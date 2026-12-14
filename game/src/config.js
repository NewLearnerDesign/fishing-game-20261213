// Dawn Ledger — layout, water and gear tables.
// The whole game is drawn on one 1280x720 canvas: the lake takes the left
// 948 pixels, the catch ledger owns the right rail, and a scale strip along
// the bottom prints what the lake holds.

export const W = 1280;
export const H = 720;
export const LAKE_W = 948; // scene width; the ledger rail starts here
export const SURFACE_Y = 302; // waterline
export const BED_Y = 648; // deepest lakebed, where the footer strip begins
export const DOCK_X = 252; // where the angler stands
export const ROD_TIP = { x: 356, y: 196 }; // rod tip at rest, before bend

// Read the Water, part one: four depth zones. Fish live in a zone, bait is
// lowered into a zone, and the two have to agree before anything bites.
export const ZONES = [
  { id: 'surface', name: 'SURFACE', top: 302, bottom: 376, tint: 'rgba(255,214,150,0.10)' },
  { id: 'shallows', name: 'SHALLOWS', top: 376, bottom: 464, tint: 'rgba(120,220,190,0.07)' },
  { id: 'deep', name: 'DEEP', top: 464, bottom: 556, tint: 'rgba(40,110,190,0.10)' },
  { id: 'abyss', name: 'ABYSS', top: 556, bottom: 648, tint: 'rgba(10,30,90,0.16)' },
];

export function zoneAt(y) {
  for (const z of ZONES) if (y >= z.top && y < z.bottom) return z;
  return y < SURFACE_Y ? ZONES[0] : ZONES[ZONES.length - 1];
}

// The lakebed shelves down away from the dock: a short cast can only fish
// the shallows, the abyss needs a long cast (or a longer rod).
export function bedYAt(x) {
  const t = Math.min(1, Math.max(0, (x - 360) / 540));
  return 452 + Math.pow(t, 1.35) * 196;
}

// Read the Water, part two: the clock. A day runs 05:30 to 19:30 and the
// light — and which species are feeding — turns with it.
export const DAY_START = 5.5 * 60; // minutes after midnight
export const DAY_END = 19.5 * 60;

export function phaseAt(minutes) {
  if (minutes < 8.5 * 60) return 'dawn';
  if (minutes < 16.5 * 60) return 'day';
  return 'dusk';
}

export const PHASE_LABEL = { dawn: 'DAWN', day: 'MIDDAY', dusk: 'DUSK' };

// Read the Water, part three: three spots. Each favours different water and
// dresses the far shore differently.
export const SPOTS = [
  { id: 'reed', name: 'Reed Bay', favour: 'shallows', note: 'calm, weedy, generous' },
  { id: 'pine', name: 'Pine Point', favour: 'deep', note: 'cold shade, big trout' },
  { id: 'jetty', name: 'Stone Jetty', favour: 'abyss', note: 'deep drop, old fish' },
];

// Six baits. Price is a one-off unlock; the right bait in the right zone is
// worth more than any rod.
export const BAITS = [
  { id: 'worm', name: 'Worm', price: 0, colour: '#e58a7a', blurb: 'honest, works everywhere' },
  { id: 'corn', name: 'Sweet Corn', price: 50, colour: '#ffd94d', blurb: 'surface fish love it' },
  { id: 'shrimp', name: 'Shrimp', price: 120, colour: '#ff9d76', blurb: 'shallows and deep feeders' },
  { id: 'dough', name: 'Dough Ball', price: 240, colour: '#f3e2b8', blurb: 'slow, heavy, tempting' },
  { id: 'minnow', name: 'Live Minnow', price: 400, colour: '#bfe3ff', blurb: 'predators cannot resist' },
  { id: 'glow', name: 'Glow Grub', price: 620, colour: '#9dffb0', blurb: 'lights up the abyss' },
];

// Three rods: reach decides how much lake you can fish, power decides how
// much tension a reel-in adds.
export const RODS = [
  { id: 'twig', name: 'Twig Rod', price: 0, reach: 0.82, power: 1.0, blurb: 'short casts, soft hands' },
  { id: 'reed', name: 'Reed Rod', price: 180, reach: 0.94, power: 1.18, blurb: 'the whole bay in range' },
  { id: 'carbon', name: 'Carbon Rod', price: 520, reach: 1.05, power: 1.38, blurb: 'abyss casts, firm reel' },
];

export const START_COINS = 40;
export const CAST_MINUTES = 15; // a cast costs a quarter hour of light
export const FIGHT_MINUTES = 5;
