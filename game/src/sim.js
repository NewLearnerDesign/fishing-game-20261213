// The simulation: cast, sink, read the bobber, strike, fight, ledger.
// Pure state + dt + input, so a bot can play a whole day in a test and the
// same seed always tells the same story.

import {
  BAITS, RODS, SPOTS, SURFACE_Y, DOCK_X, ROD_TIP, DAY_END,
  CAST_MINUTES, FIGHT_MINUTES, bedYAt, zoneAt, phaseAt,
} from './config.js';
import { speciesInZone, appetite } from './species.js';
import { newDay, recordCatch } from './state.js';

function say(state, text, seconds = 3.2) {
  state.message = text;
  state.messageT = seconds;
}

function splash(state, x, y, count, colour = '#dff4ff') {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x, y,
      vx: state.vrng.range(-70, 70),
      vy: state.vrng.range(-190, -40),
      life: state.vrng.range(0.35, 0.8),
      colour,
      size: state.vrng.range(1.6, 3.6),
    });
  }
  state.ripples.push({ x, y: SURFACE_Y + 4, r: 6, life: 1 });
}

function setMode(state, mode) {
  state.mode = mode;
  state.modeT = 0;
}

// Gear keys cycle through what you own. Cycling past your best item buys
// the next one if the purse allows — never a forced purchase on the way
// back to the free Worm or Twig Rod.
function cycleGear(state, kind) {
  const table = kind === 'bait' ? BAITS : RODS;
  const owned = kind === 'bait' ? state.ownedBaits : state.ownedRods;
  const current = kind === 'bait' ? state.baitIdx : state.rodIdx;
  const equip = (idx) => {
    if (kind === 'bait') state.baitIdx = idx;
    else state.rodIdx = idx;
  };
  const nextOwned = table.findIndex((item, idx) => idx > current && owned[idx]);
  if (nextOwned >= 0) {
    equip(nextOwned);
    say(state, `${table[nextOwned].name} — ${table[nextOwned].blurb}`);
    return;
  }
  const nextToBuy = table.findIndex((item, idx) => !owned[idx]);
  if (nextToBuy >= 0 && state.coins >= table[nextToBuy].price) {
    state.coins -= table[nextToBuy].price;
    owned[nextToBuy] = true;
    equip(nextToBuy);
    say(state, `Bought ${table[nextToBuy].name} for ${table[nextToBuy].price} coins`);
    state.events.push('buy');
    return;
  }
  if (nextToBuy >= 0) {
    say(state, `${table[nextToBuy].name} costs ${table[nextToBuy].price} coins — not yet`);
  }
  equip(0);
}

function beginCast(state) {
  const rod = RODS[state.rodIdx];
  state.castX = Math.min(918, 392 + state.power * 520 * rod.reach);
  state.minutes += CAST_MINUTES;
  state.interest = 0;
  setMode(state, 'cast');
  state.events.push('cast');
}

function landCast(state) {
  state.lure.x = state.castX;
  state.lure.y = SURFACE_Y + 26;
  splash(state, state.castX, SURFACE_Y, 16);
  state.events.push('splash');
  const depth = bedYAt(state.castX);
  const zone = zoneAt(depth - 20).name;
  say(state, `Lure down. This cast can reach the ${zone.toLowerCase()} — ↑ ↓ to set depth`);
  setMode(state, 'wait');
}

// Which fish, if any, is looking at the lure right now?
function interestedFish(state) {
  const zone = zoneAt(state.lure.y);
  const bait = BAITS[state.baitIdx];
  const phase = phaseAt(state.minutes);
  const spot = SPOTS[state.spotIdx];
  const pool = [];
  let best = 0;
  for (const sp of speciesInZone(zone.id)) {
    const a = appetite(sp, bait.id, phase, spot);
    if (a > 0) pool.push({ sp, a });
    if (a > best) best = a;
  }
  return { zone, pool, best };
}

function rollHooked(state, pool) {
  const total = pool.reduce((sum, p) => sum + p.a, 0);
  let roll = state.rng.next() * total;
  let chosen = pool[pool.length - 1].sp;
  for (const p of pool) {
    roll -= p.a;
    if (roll <= 0) { chosen = p.sp; break; }
  }
  // Weight leans small; the monsters are rare and the ledger knows it.
  const t = Math.pow(state.rng.next(), 1.6);
  const kg = chosen.kgMin + t * (chosen.kgMax - chosen.kgMin);
  return { sp: chosen, kg: Math.round(kg * 10) / 10 };
}

function strike(state) {
  const { pool } = interestedFish(state);
  if (pool.length === 0) return;
  const { sp, kg } = rollHooked(state, pool);
  state.hooked = {
    sp, kg,
    x: state.lure.x,
    y: state.lure.y,
    tension: 38,
    strain: 0,
    slack: 0,
    stamina: 1,
    runPhase: 'calm', // calm -> telegraph -> run
    runT: state.rng.range(1.1, 2.2),
    runDir: 1,
    fightT: 0,
  };
  state.minutes += FIGHT_MINUTES;
  say(state, `Hooked! Something ${kg >= 3 ? 'heavy' : 'lively'}!`);
  state.events.push('hook');
  splash(state, state.lure.x, SURFACE_Y, 22);
  setMode(state, 'fight');
}

function loseFish(state, why) {
  say(state, why, 4);
  state.events.push(why.includes('snapped') ? 'snap' : 'escape');
  state.hooked = null;
  state.interest = 0;
  setMode(state, 'ready');
}

function landFish(state) {
  const { sp, kg } = state.hooked;
  const row = recordCatch(state, sp, kg);
  state.hooked = null;
  splash(state, DOCK_X + 92, SURFACE_Y, 34, '#ffe9a8');
  state.events.push('catch');
  say(state, `${row.name} in the ledger: ${row.kg.toFixed(1)} kg, +${row.coins} coins`, 4);
  setMode(state, 'caught');
}

function stepWait(state, dt, input) {
  // Depth is the player's half of Read the Water.
  const bed = bedYAt(state.lure.x) - 16;
  if (input.down) state.lure.y = Math.min(bed, state.lure.y + 150 * dt);
  if (input.up) state.lure.y = Math.max(SURFACE_Y + 18, state.lure.y - 150 * dt);

  const { zone, pool, best } = interestedFish(state);
  if (pool.length === 0) {
    state.interest = Math.max(0, state.interest - dt * 0.2);
    if (state.modeT > 2.5 && state.messageT <= 0) {
      say(state, `Nothing feeds in the ${zone.name.toLowerCase()} at this hour — move the lure`);
    }
  } else {
    // A favourite bait in favoured water bites in a few seconds; a wrong
    // bait is a long, quiet wait. Interest is capped so a bite never
    // arrives the instant the lure lands.
    const rate = Math.min(0.26, 0.04 + best * 0.11);
    const before = state.interest;
    state.interest = Math.min(1, state.interest + rate * dt);
    // False nibbles: the bobber dips, but striking now scares the fish.
    if (before < 0.45 && state.interest >= 0.45 && state.rng.chance(0.75)) {
      state.nibbleT = 0.45;
      state.events.push('nibble');
      say(state, 'A nibble… not yet. Wait for the bobber to dive', 2.2);
    }
    if (state.interest >= 1) {
      state.biteT = 0.95;
      state.events.push('bite');
      splash(state, state.lure.x, SURFACE_Y, 10);
      setMode(state, 'bite');
      return;
    }
  }

  if (input.press) {
    // Struck at a nibble: the water goes quiet again.
    state.interest *= 0.3;
    say(state, 'Too soon — you struck at a nibble and scared it off');
    state.events.push('escape');
  }
  if (input.retrieve) {
    say(state, 'Reeled in. Choose a bait, a spot, a depth — then cast');
    setMode(state, 'ready');
  }
}

function stepFight(state, dt, input) {
  const f = state.hooked;
  const rod = RODS[state.rodIdx];
  f.fightT += dt;
  f.stamina = Math.max(0.25, 1 - f.fightT / 26); // a long fight tires any fish
  const strength = (0.55 + Math.min(1.6, f.kg * 0.22)) * f.stamina;

  // Runs are telegraphed: the fish turns and splashes before it bolts, so
  // letting go of the reel in time is reading, not reflex.
  f.runT -= dt;
  if (f.runPhase === 'calm' && f.runT <= 0) {
    f.runPhase = 'telegraph';
    f.runT = 0.55;
    f.runDir = state.rng.chance(0.78) ? 1 : -1;
    splash(state, f.x, SURFACE_Y, 8);
  } else if (f.runPhase === 'telegraph' && f.runT <= 0) {
    f.runPhase = 'run';
    f.runT = state.rng.range(0.9, 1.6);
    state.events.push('run');
  } else if (f.runPhase === 'run' && f.runT <= 0) {
    f.runPhase = 'calm';
    f.runT = state.rng.range(1.2, 2.6) / strength;
  }
  const running = f.runPhase === 'run';

  if (input.hold) {
    const pull = (running ? 14 : 66) * rod.power / (0.7 + f.kg * 0.18);
    f.x -= pull * dt;
    f.tension += (running ? 64 : 23) * strength * dt;
  } else if (running) {
    // A running fish keeps the line taut by itself; the danger is the
    // snap, not slack, until it turns back toward you.
    f.tension += 4 * strength * dt;
    f.x += 88 * strength * f.runDir * dt;
  } else {
    f.tension -= 30 * dt;
    f.x += 9 * dt; // a resting fish drifts back out
  }
  f.x = Math.min(880, f.x);
  // The fish fights in its own water, rising as it nears the dock.
  const homeY = Math.min(bedYAt(f.x) - 30, state.lure.y);
  const rise = Math.max(0, (520 - f.x) / 520);
  f.y += ((homeY - rise * (homeY - SURFACE_Y - 46)) - f.y) * Math.min(1, dt * 3);

  f.tension = Math.max(0, Math.min(112, f.tension));
  f.strain = f.tension > 92 ? f.strain + dt : Math.max(0, f.strain - dt * 2);
  f.slack = f.tension < 9 ? f.slack + dt : Math.max(0, f.slack - dt * 2);

  if (f.strain > 0.65) return loseFish(state, 'The line snapped — ease off when it runs');
  if (f.slack > 1.8) return loseFish(state, 'Slack line, gone fish — keep some tension on');
  if (f.x <= DOCK_X + 96) return landFish(state);
}

export function step(state, dt, input) {
  state.clock += dt;
  state.modeT += dt;
  if (state.messageT > 0) state.messageT -= dt;
  if (state.nibbleT > 0) state.nibbleT -= dt;

  // The light moves whether you fish or not, but never mid-fight.
  if (state.mode !== 'fight' && state.mode !== 'summary') {
    state.minutes += dt * 0.55;
  }
  if (state.minutes >= DAY_END && (state.mode === 'ready' || state.mode === 'wait')) {
    say(state, 'Last light. The ledger closes for today', 5);
    state.events.push('summary');
    setMode(state, 'summary');
  }

  // Particles and ripples are weather, not gameplay.
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 520 * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const r of state.ripples) { r.r += 46 * dt; r.life -= dt * 0.8; }
  state.ripples = state.ripples.filter((r) => r.life > 0);

  switch (state.mode) {
    case 'ready':
      if (input.bait) cycleGear(state, 'bait');
      if (input.rod) cycleGear(state, 'rod');
      if (input.spot >= 0 && input.spot !== state.spotIdx) {
        state.spotIdx = input.spot;
        state.minutes += 30;
        say(state, `Walked to ${SPOTS[state.spotIdx].name} — ${SPOTS[state.spotIdx].note}`);
      }
      if (input.press) { state.power = 0; state.powerDir = 1; setMode(state, 'aim'); }
      break;

    case 'aim':
      state.power += state.powerDir * dt * 1.15;
      if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
      if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
      if (!input.hold && state.modeT > 0.12) beginCast(state);
      break;

    case 'cast': {
      const t = Math.min(1, state.modeT / 0.85);
      state.lure.x = ROD_TIP.x + (state.castX - ROD_TIP.x) * t;
      state.lure.y = ROD_TIP.y + (SURFACE_Y - ROD_TIP.y) * t - Math.sin(t * Math.PI) * 120;
      if (t >= 1) landCast(state);
      break;
    }

    case 'wait':
      stepWait(state, dt, input);
      break;

    case 'bite':
      state.biteT -= dt;
      if (input.press) strike(state);
      else if (state.biteT <= 0) {
        state.interest = 0.3;
        say(state, 'It took the bait and left. Watch for the dive, then strike');
        setMode(state, 'wait');
      }
      break;

    case 'fight':
      stepFight(state, dt, input);
      break;

    case 'caught':
      if (input.press || state.modeT > 2.6) {
        if (state.minutes >= DAY_END) setMode(state, 'summary');
        else { say(state, 'Cast again — the light is still good'); setMode(state, 'ready'); }
      }
      break;

    case 'summary':
      // A press that lands on the very frame the day ends must not skip
      // the ledger the player just earned.
      if (state.modeT > 0.4 && (input.confirm || input.press)) newDay(state);
      break;
  }
  return state;
}
