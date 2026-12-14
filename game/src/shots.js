// Screenshot states, reached the honest way: every ledger row below is a
// real catch recorded through recordCatch and every purchase is paid for
// out of those takings, so the coins on screen always add up. Open the
// game with ?shot=cover, ?shot=catch, ?shot=bite or ?shot=dusk.

import { BAITS, RODS } from './config.js';
import { SPECIES } from './species.js';
import { recordCatch } from './state.js';

function earn(state, name, kg, minutes) {
  state.minutes = minutes;
  return recordCatch(state, SPECIES.find((sp) => sp.name === name), kg);
}

function buy(state, kind, name) {
  const table = kind === 'bait' ? BAITS : RODS;
  const owned = kind === 'bait' ? state.ownedBaits : state.ownedRods;
  const idx = table.findIndex((item) => item.name === name);
  if (!owned[idx] && state.coins >= table[idx].price) {
    state.coins -= table[idx].price;
    owned[idx] = true;
  }
  if (kind === 'bait') state.baitIdx = idx;
  else state.rodIdx = idx;
}

function hook(state, name, kg, x, y, tension, runPhase = 'calm') {
  state.hooked = {
    sp: SPECIES.find((sp) => sp.name === name),
    kg, x, y, tension,
    strain: 0, slack: 0, stamina: 0.82,
    runPhase, runT: 0.4, runDir: 1, fightT: 6,
  };
  state.lure = { x, y };
  state.mode = 'fight';
  state.modeT = 6;
}

export function applyShot(state, name) {
  state.clock = 42; // a settled lake: fish mid-cruise, reeds mid-sway
  if (name === 'cover') {
    // Dawn, mid-fight: four fish in the ledger (each at least a cast, a
    // wait and a fight apart, all dawn feeders), Shrimp on a Reed Rod
    // bought from the takings, and a Golden Koi turning before it runs.
    earn(state, 'Reed Bass', 3.0, 356);
    earn(state, 'Dawn Trout', 2.4, 382);
    earn(state, 'Golden Koi', 2.9, 408);
    earn(state, 'Reed Bass', 2.6, 434);
    buy(state, 'bait', 'Sweet Corn');
    buy(state, 'bait', 'Shrimp');
    buy(state, 'rod', 'Reed Rod');
    state.minutes = 452; // 07:32, mid-fight after the 07:14 catch
    state.spotIdx = 0;
    hook(state, 'Golden Koi', 2.6, 688, 424, 68, 'telegraph');
    state.message = 'Hooked! Something heavy!';
    state.messageT = 9;
  } else if (name === 'catch') {
    earn(state, 'Sunny Perch', 0.6, 362);
    earn(state, 'Reed Bass', 1.9, 394);
    earn(state, 'Golden Koi', 2.8, 428);
    state.minutes = 428; // 07:08, still dawn
    state.mode = 'caught';
    state.modeT = 0.55;
    state.message = 'Golden Koi in the ledger: 2.8 kg, +185 coins';
    state.messageT = 9;
  } else if (name === 'bite') {
    earn(state, 'Sunny Perch', 0.5, 356);
    earn(state, 'Reed Bass', 1.2, 382);
    buy(state, 'bait', 'Sweet Corn');
    state.minutes = 404; // 06:44
    state.lure = { x: 724, y: 428 };
    state.castX = 724;
    state.interest = 1;
    state.biteT = 0.8;
    state.mode = 'bite';
    state.modeT = 0.15;
    state.message = 'The bobber dives — strike now!';
    state.messageT = 9;
  } else if (name === 'dusk') {
    // A full day behind you: eight fish, real tackle bought, ember light
    // over Stone Jetty and the abyss still to fish.
    // Every fish below is caught inside its own feeding window.
    earn(state, 'Reed Bass', 3.2, 370);
    earn(state, 'Pine Trout', 3.6, 452);
    earn(state, 'Amber Perch', 1.3, 620);
    earn(state, 'River Sturgeon', 5.5, 760);
    earn(state, 'Copper Bream', 1.5, 870);
    earn(state, 'Ironjaw Pike', 6.0, 1030);
    earn(state, 'Moon Char', 2.6, 1082);
    earn(state, 'Velvet Eel', 2.0, 1124);
    buy(state, 'bait', 'Sweet Corn');
    buy(state, 'bait', 'Shrimp');
    buy(state, 'bait', 'Dough Ball');
    buy(state, 'rod', 'Reed Rod');
    state.minutes = 1132; // 18:52
    state.spotIdx = 2;
    state.mode = 'ready';
    state.message = 'Last light over Stone Jetty — one more cast into the abyss?';
    state.messageT = 9;
  }
  return state;
}
