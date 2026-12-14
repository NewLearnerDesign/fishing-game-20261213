// Game state: one object, created fresh from a seed. The simulation in
// sim.js is the only thing that mutates it; the renderer only reads.

import { BAITS, RODS, START_COINS, DAY_START, SURFACE_Y } from './config.js';
import { makeRng } from './random.js';

export function newGame(seed = 20261213) {
  return {
    seed,
    rng: makeRng(seed), // gameplay rolls: bites, weights, runs
    vrng: makeRng(seed ^ 0x5eed), // visual-only rolls: splashes, bubbles
    day: 1,
    minutes: DAY_START,
    coins: START_COINS,
    earnedToday: 0,
    spotIdx: 0,
    baitIdx: 0,
    rodIdx: 0,
    ownedBaits: BAITS.map((b) => b.price === 0),
    ownedRods: RODS.map((r) => r.price === 0),
    mode: 'ready', // ready | aim | cast | wait | bite | fight | caught | summary
    modeT: 0, // seconds spent in the current mode
    clock: 0, // animation clock, seconds since the day began
    power: 0,
    powerDir: 1,
    castX: 640,
    lure: { x: 640, y: SURFACE_Y + 40 },
    interest: 0, // how close the water is to biting, 0..1
    nibbleT: 0, // bobber dip animation after a false nibble
    biteT: 0, // seconds left in the strike window
    hooked: null, // { sp, kg, x, y, tension, strain, slack, stamina, run }
    lastCatch: null, // ledger row of the fish on the banner
    ledger: [],
    best: null,
    message: 'Hold SPACE to aim your cast',
    messageT: 6,
    particles: [],
    ripples: [],
    events: [], // sound cues for main.js to drain
  };
}

export function newDay(state) {
  state.day += 1;
  state.minutes = DAY_START;
  state.earnedToday = 0;
  state.ledger = [];
  state.best = null;
  state.mode = 'ready';
  state.modeT = 0;
  state.hooked = null;
  state.interest = 0;
  state.message = `Day ${state.day} — first light on the water`;
  state.messageT = 5;
}

// The one honest way a fish enters the books: sim.js calls it when a fight
// is won, and the screenshot presets call it to build a reachable ledger.
export function recordCatch(state, sp, kg) {
  const coins = Math.max(1, Math.round(kg * sp.rate));
  const row = {
    name: sp.name,
    kg: Math.round(kg * 10) / 10,
    coins,
    colour: sp.body,
    zone: sp.zone,
    clock: formatClock(state.minutes),
  };
  state.ledger.push(row);
  state.coins += coins;
  state.earnedToday += coins;
  if (!state.best || row.kg > state.best.kg) state.best = row;
  state.lastCatch = row;
  return row;
}

export function formatClock(minutes) {
  const m = Math.floor(minutes);
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}
