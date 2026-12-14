// The 24 species of Dawn Ledger lake: six per depth zone. Each one has a
// home zone, a feeding window, baits it cannot ignore, a body the renderer
// draws from (length, depth, pattern, colours) and a price per kilo, so the
// ledger at the end of the day reads like a market report.

const S = (name, zone, kg, rate, body, belly, pattern, phases, baits, len) => ({
  name, zone, kgMin: kg[0], kgMax: kg[1], rate, body, belly, pattern, phases, baits, len,
});

export const SPECIES = [
  // Surface — dawn risers and sun chasers, cheap but eager.
  S('Sunny Perch', 'surface', [0.2, 0.9], 12, '#f2a541', '#ffe3ae', 'stripes', ['dawn', 'day'], ['worm', 'corn'], 44),
  S('Glass Minnow', 'surface', [0.1, 0.4], 16, '#bfe3ff', '#ffffff', 'plain', ['dawn', 'day', 'dusk'], ['worm'], 34),
  S('Dawn Trout', 'surface', [0.6, 2.4], 26, '#7fb069', '#f4e8c1', 'spots', ['dawn'], ['corn', 'minnow'], 58),
  S('Ripple Carp', 'surface', [0.8, 3.2], 14, '#c98a4b', '#f0d7ae', 'scales', ['day'], ['corn', 'dough'], 64),
  S('Ember Koi', 'surface', [0.5, 1.8], 48, '#e4572e', '#fff1d6', 'patches', ['dawn', 'dusk'], ['dough', 'corn'], 56),
  S('Skimmer Pike', 'surface', [1.2, 4.5], 28, '#5b8e7d', '#dce8c8', 'stripes', ['dusk'], ['minnow'], 78),

  // Shallows — the working water of Reed Bay.
  S('Reed Bass', 'shallows', [0.7, 3.4], 24, '#6a994e', '#e9f2c9', 'stripes', ['dawn', 'day', 'dusk'], ['worm', 'corn', 'shrimp'], 62),
  S('Bluegill', 'shallows', [0.2, 0.8], 13, '#4d96ff', '#cfe8ff', 'plain', ['day'], ['worm', 'corn'], 40),
  S('Mud Catfish', 'shallows', [1.0, 5.0], 18, '#7d6b5d', '#d8c9b4', 'plain', ['dusk'], ['dough', 'shrimp'], 72),
  S('Copper Bream', 'shallows', [0.4, 1.6], 17, '#d08c60', '#f7e3c3', 'scales', ['day', 'dusk'], ['corn', 'dough'], 52),
  S('Velvet Eel', 'shallows', [0.5, 2.2], 32, '#5e548e', '#cdbfe8', 'eel', ['dusk'], ['shrimp', 'worm'], 84),
  S('Golden Koi', 'shallows', [0.8, 3.0], 66, '#ffb703', '#fff3c4', 'patches', ['dawn'], ['dough'], 60),

  // Deep — cold, patient, worth the wait.
  S('Pine Trout', 'deep', [0.9, 3.8], 30, '#588157', '#eef3d8', 'spots', ['dawn', 'day'], ['minnow', 'shrimp'], 66),
  S('Slate Walleye', 'deep', [1.0, 4.2], 34, '#6c7a89', '#e8eef2', 'stripes', ['dusk', 'dawn'], ['minnow'], 70),
  S('Amber Perch', 'deep', [0.4, 1.4], 22, '#e0a458', '#fbe8c8', 'stripes', ['day'], ['shrimp', 'worm'], 48),
  S('River Sturgeon', 'deep', [2.5, 9.0], 26, '#8d99ae', '#edf2f4', 'scales', ['day', 'dusk'], ['dough', 'shrimp'], 96),
  S('Moon Char', 'deep', [0.7, 2.8], 40, '#9bb7d4', '#ffffff', 'spots', ['dusk'], ['glow', 'shrimp'], 60),
  S('Ironjaw Pike', 'deep', [1.8, 6.5], 37, '#43614e', '#cfdcc0', 'stripes', ['dawn', 'dusk'], ['minnow'], 88),

  // Abyss — the old fish under Stone Jetty. Glow Grub country.
  S('Lantern Fish', 'abyss', [0.3, 1.1], 52, '#3a5a80', '#bfe3ff', 'glow', ['dawn', 'day', 'dusk'], ['glow'], 46),
  S('Gloom Catfish', 'abyss', [2.0, 8.0], 36, '#4a4e69', '#c9cbd6', 'plain', ['dusk'], ['dough', 'glow'], 92),
  S('Crystal Carp', 'abyss', [1.2, 4.0], 60, '#a8dadc', '#ffffff', 'scales', ['dawn'], ['glow', 'corn'], 68),
  S('Ember Eel', 'abyss', [0.8, 3.0], 50, '#9d4edd', '#e0c3fc', 'eel', ['day', 'dusk'], ['glow', 'shrimp'], 90),
  S('Old King Salmon', 'abyss', [3.0, 11.0], 46, '#bc6c25', '#f7e8cf', 'spots', ['dawn'], ['minnow', 'glow'], 102),
  S('Ledger Leviathan', 'abyss', [5.0, 16.0], 82, '#1d3557', '#a8dadc', 'glow', ['dusk'], ['glow', 'minnow'], 118),
];

export function speciesInZone(zoneId) {
  return SPECIES.filter((sp) => sp.zone === zoneId);
}

// How much a species wants this bait, in this light, at this spot.
// 0 means it will not touch it; the bite clock in sim.js feeds on this.
export function appetite(sp, baitId, phase, spot) {
  if (!sp.phases.includes(phase)) return 0;
  let a = sp.baits.includes(baitId) ? 1 : 0.22;
  if (sp.baits[0] === baitId) a = 1.35; // a favourite bait is a dinner bell
  if (spot.favour === sp.zone) a *= 1.3;
  return a;
}
