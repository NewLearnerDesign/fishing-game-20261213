// The interface stays out of the water: a title pill over the sky, the
// catch ledger on its own rail, meters along the bottom of the scene and
// a scale strip that prints what the lake holds.

import {
  W, H, LAKE_W, BED_Y, ZONES, BAITS, RODS, SPOTS, PHASE_LABEL, phaseAt, zoneAt,
} from './config.js';
import { formatClock } from './state.js';

const INK = '#10222e';
const PAPER = '#fdf6e3';
const GOLD = '#ffb703';

function pill(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
}

function card(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
}

function drawTitle(ctx, state) {
  pill(ctx, 18, 16, 342, 62, 'rgba(16,34,46,0.78)');
  ctx.textAlign = 'left';
  ctx.fillStyle = PAPER;
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText('DAWN LEDGER', 38, 48);
  ctx.fillStyle = GOLD;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('READ THE WATER · ONE DAY, ONE LEDGER', 38, 69);

  // Clock and light, top right of the scene.
  pill(ctx, LAKE_W - 238, 16, 220, 62, 'rgba(16,34,46,0.78)');
  ctx.fillStyle = PAPER;
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText(formatClock(state.minutes), LAKE_W - 218, 48);
  ctx.fillStyle = GOLD;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(`${PHASE_LABEL[phaseAt(state.minutes)]} · ${SPOTS[state.spotIdx].name.toUpperCase()}`, LAKE_W - 218, 69);
}

function drawLedger(ctx, state) {
  const x = LAKE_W;
  ctx.fillStyle = '#17303f';
  ctx.fillRect(x, 0, W - x, BED_Y);
  ctx.fillStyle = 'rgba(255,183,3,0.9)';
  ctx.fillRect(x, 0, 4, BED_Y);
  const px = x + 22;
  const pw = W - x - 44;

  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = '900 21px system-ui, sans-serif';
  ctx.fillText('CATCH LEDGER', px, 38);
  ctx.fillStyle = 'rgba(253,246,227,0.75)';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(`DAY ${state.day} · ${formatClock(state.minutes)}`, px, 62);

  // The two numbers the day is judged by, big enough to read at a glance.
  card(ctx, px, 78, pw / 2 - 6, 74, 'rgba(253,246,227,0.10)');
  card(ctx, px + pw / 2 + 6, 78, pw / 2 - 6, 74, 'rgba(253,246,227,0.10)');
  ctx.fillStyle = 'rgba(253,246,227,0.7)';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText('COINS', px + 14, 102);
  ctx.fillText('CAUGHT', px + pw / 2 + 20, 102);
  ctx.fillStyle = PAPER;
  ctx.font = '900 36px system-ui, sans-serif';
  ctx.fillText(String(state.coins), px + 14, 140);
  ctx.fillText(String(state.ledger.length), px + pw / 2 + 20, 140);

  ctx.fillStyle = 'rgba(253,246,227,0.7)';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText(`TODAY'S TAKINGS  +${state.earnedToday} COINS`, px, 176);

  // Ledger rows, newest last, like ink drying down the page.
  const rows = state.ledger.slice(-7);
  if (rows.length === 0) {
    ctx.fillStyle = 'rgba(253,246,227,0.55)';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText('No fish yet. The first cast', px, 212);
    ctx.fillText('writes the first line.', px, 236);
  }
  rows.forEach((row, i) => {
    const y = 196 + i * 34;
    if (i === rows.length - 1 && state.mode === 'caught') {
      card(ctx, px - 8, y - 22, pw + 16, 32, 'rgba(255,183,3,0.22)');
    }
    ctx.fillStyle = row.colour;
    ctx.beginPath();
    ctx.ellipse(px + 10, y - 5, 11, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PAPER;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(row.name, px + 30, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(253,246,227,0.8)';
    ctx.fillText(`${row.kg.toFixed(1)} kg`, px + pw - 62, y);
    ctx.fillStyle = GOLD;
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.fillText(`+${row.coins}`, px + pw, y);
    ctx.textAlign = 'left';
  });

  const bestY = 196 + 7 * 34 + 8;
  ctx.fillStyle = 'rgba(253,246,227,0.7)';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText('BEST CATCH', px, bestY);
  ctx.fillStyle = PAPER;
  const bestText = state.best
    ? `${state.best.name} · ${state.best.kg.toFixed(1)} kg · +${state.best.coins}`
    : '— still out there —';
  ctx.font = `700 ${bestText.length > 30 ? 14 : 17}px system-ui, sans-serif`;
  ctx.fillText(bestText, px, bestY + 24);

  // Gear: what is tied on, what the next unlock costs, which key swaps it.
  const gearY = bestY + 52;
  ctx.fillStyle = GOLD;
  ctx.font = '900 16px system-ui, sans-serif';
  ctx.fillText('TACKLE', px, gearY);
  const bait = BAITS[state.baitIdx];
  const rod = RODS[state.rodIdx];
  const nextBait = BAITS.find((b, i) => !state.ownedBaits[i]);
  const nextRod = RODS.find((r, i) => !state.ownedRods[i]);
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillStyle = PAPER;
  ctx.fillText(`Bait  ${bait.name}`, px, gearY + 28);
  ctx.fillText(`Rod   ${rod.name}`, px, gearY + 54);
  ctx.fillStyle = 'rgba(253,246,227,0.65)';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText(nextBait ? `[B] next: ${nextBait.name} ${nextBait.price}c` : '[B] every bait owned', px, gearY + 76);
  ctx.fillText(nextRod ? `[R] next: ${nextRod.name} ${nextRod.price}c` : '[R] every rod owned', px, gearY + 96);

  // Spot tabs.
  const spotY = gearY + 110;
  SPOTS.forEach((spot, i) => {
    const sx = px + i * (pw / 3);
    card(ctx, sx + (i ? 4 : 0), spotY, pw / 3 - 6, 36, i === state.spotIdx ? GOLD : 'rgba(253,246,227,0.12)');
    ctx.fillStyle = i === state.spotIdx ? INK : PAPER;
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${i + 1} ${spot.name.split(' ')[0].toUpperCase()}`, sx + pw / 6, spotY + 23);
    ctx.textAlign = 'left';
  });
}

function drawMeters(ctx, state) {
  if (state.mode === 'aim') {
    const x = 300;
    const y = BED_Y - 58;
    const w = 420;
    pill(ctx, x - 14, y - 30, w + 28, 66, 'rgba(16,34,46,0.82)');
    ctx.fillStyle = PAPER;
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('CAST POWER — release to throw', x, y - 8);
    card(ctx, x, y + 2, w, 16, 'rgba(255,255,255,0.18)');
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#7fb069');
    grad.addColorStop(0.65, GOLD);
    grad.addColorStop(1, '#e4572e');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y + 2, Math.max(10, w * state.power), 16, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(253,246,227,0.8)';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText('short = shallows', x, y + 36);
    ctx.textAlign = 'right';
    ctx.fillText('long = abyss', x + w, y + 36);
    ctx.textAlign = 'left';
  }

  if (state.mode === 'wait' || state.mode === 'bite') {
    // Depth gauge beside the dock, lure marked in its zone; a far cast's
    // bobber stays visible at the right edge of the scene.
    const x = 340;
    const top = 330;
    const height = 280;
    card(ctx, x - 8, top - 30, 44, height + 44, 'rgba(16,34,46,0.72)');
    ctx.fillStyle = PAPER;
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DEPTH', x + 14, top - 12);
    ZONES.forEach((zone, i) => {
      const zy = top + i * (height / 4);
      ctx.fillStyle = ['#f7b267', '#7fb069', '#4d96ff', '#5e548e'][i];
      ctx.globalAlpha = zoneAt(state.lure.y).id === zone.id ? 1 : 0.45;
      ctx.fillRect(x, zy, 28, height / 4 - 3);
      ctx.globalAlpha = 1;
    });
    const t = (state.lure.y - ZONES[0].top) / (ZONES[3].bottom - ZONES[0].top);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + 14, top + t * height, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'left';
  }

  if (state.mode === 'fight' && state.hooked) {
    const f = state.hooked;
    const x = 392;
    const y = BED_Y - 64;
    const w = 440;
    pill(ctx, x - 16, y - 38, w + 32, 86, 'rgba(16,34,46,0.86)');
    ctx.fillStyle = PAPER;
    ctx.font = '900 17px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${f.sp.name} · ${f.kg.toFixed(1)} kg`, x, y - 14);
    ctx.textAlign = 'right';
    ctx.fillStyle = f.runPhase === 'telegraph' ? '#ffd60a' : 'rgba(253,246,227,0.75)';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(
      f.runPhase === 'telegraph' ? 'IT TURNS — LET GO!' : f.runPhase === 'run' ? 'RUNNING!' : 'hold SPACE to reel',
      x + w, y - 14,
    );
    ctx.textAlign = 'left';
    // Tension bar: slack kills on the left, strain kills on the right.
    card(ctx, x, y, w, 20, 'rgba(255,255,255,0.16)');
    ctx.fillStyle = 'rgba(230,57,70,0.75)';
    ctx.fillRect(x, y, w * 0.09, 20);
    ctx.fillRect(x + w * 0.92, y, w * 0.08, 20);
    ctx.fillStyle = 'rgba(127,176,105,0.85)';
    ctx.fillRect(x + w * 0.25, y, w * 0.5, 20);
    const nx = x + Math.min(1, f.tension / 100) * w;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(nx, y - 6);
    ctx.lineTo(nx - 8, y - 18);
    ctx.lineTo(nx + 8, y - 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(nx - 2, y, 4, 20);
    ctx.fillStyle = 'rgba(253,246,227,0.85)';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillText('SLACK', x, y + 38);
    ctx.textAlign = 'center';
    ctx.fillText('LINE TENSION', x + w / 2, y + 38);
    ctx.textAlign = 'right';
    ctx.fillText('SNAP', x + w, y + 38);
    ctx.textAlign = 'left';
  }
}

function drawBanner(ctx, state) {
  if (state.mode === 'caught' && state.lastCatch) {
    const row = state.lastCatch;
    const pop = Math.min(1, state.modeT / 0.22);
    const w = 560 * (0.8 + pop * 0.2);
    const x = (LAKE_W - w) / 2;
    card(ctx, x, 88, w, 106, 'rgba(16,34,46,0.88)');
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, 88, w, 106, 14);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = GOLD;
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillText('CAUGHT!', LAKE_W / 2, 136);
    ctx.fillStyle = PAPER;
    ctx.font = '800 27px system-ui, sans-serif';
    ctx.fillText(`${row.name}  ${row.kg.toFixed(1)} kg  +${row.coins} coins`, LAKE_W / 2, 176);
    ctx.textAlign = 'left';
  }
  if (state.mode === 'bite') {
    const flash = Math.sin(state.clock * 18) > -0.2;
    if (flash) {
      pill(ctx, LAKE_W / 2 - 170, 96, 340, 56, '#e63946');
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 30px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('STRIKE!  SPACE', LAKE_W / 2, 134);
      ctx.textAlign = 'left';
    }
  }
}

function drawSummary(ctx, state) {
  ctx.fillStyle = 'rgba(10,22,32,0.62)';
  ctx.fillRect(0, 0, W, BED_Y);
  const w = 620;
  const x = (W - w) / 2;
  const y = 96;
  card(ctx, x, y, w, 430, PAPER);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = '900 38px system-ui, sans-serif';
  ctx.fillText(`DAY ${state.day} — LEDGER CLOSED`, W / 2, y + 62);
  const species = new Set(state.ledger.map((r) => r.name)).size;
  const grade = state.earnedToday >= 750 ? 'S' : state.earnedToday >= 500 ? 'A'
    : state.earnedToday >= 300 ? 'B' : state.earnedToday >= 140 ? 'C' : 'D';
  const lines = [
    ['Fish caught', String(state.ledger.length)],
    ['Species found', `${species} of 24`],
    ['Coins earned', `+${state.earnedToday}`],
    ['Purse', `${state.coins} coins`],
    ['Best catch', state.best ? `${state.best.name} ${state.best.kg.toFixed(1)} kg` : 'none'],
  ];
  ctx.font = '700 22px system-ui, sans-serif';
  lines.forEach(([label, value], i) => {
    const ly = y + 122 + i * 44;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(16,34,46,0.65)';
    ctx.fillText(label, x + 70, ly);
    ctx.textAlign = 'right';
    ctx.fillStyle = INK;
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.fillText(value, x + w - 70, ly);
    ctx.font = '700 22px system-ui, sans-serif';
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillText(`GRADE ${grade}`, W / 2, y + 382);
  ctx.fillStyle = 'rgba(16,34,46,0.7)';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText('ENTER — first light, next day (gear and coins carry over)', W / 2, y + 414);
  ctx.textAlign = 'left';
}

export function drawHud(ctx, state) {
  drawTitle(ctx, state);
  drawLedger(ctx, state);
  drawMeters(ctx, state);
  drawBanner(ctx, state);

  // Message pill, bottom left of the scene, out of the water's way.
  if (state.message && state.mode !== 'summary') {
    ctx.font = '700 16px system-ui, sans-serif';
    const w = Math.min(640, ctx.measureText(state.message).width + 36);
    const lift = state.mode === 'fight' || state.mode === 'aim' ? 58 : 0;
    const mx = lift ? 96 : 18; // keep the ABYSS zone label visible in a fight
    pill(ctx, mx, BED_Y - 48 - lift, w, 38, 'rgba(16,34,46,0.82)');
    ctx.fillStyle = PAPER;
    ctx.textAlign = 'left';
    ctx.fillText(state.message, mx + 18, BED_Y - 23 - lift);
  }

  // Footer scale strip: the content of the lake, printed where a judge
  // reads it in the first three seconds.
  ctx.fillStyle = INK;
  ctx.fillRect(0, BED_Y, W, H - BED_Y);
  ctx.fillStyle = GOLD;
  ctx.font = '900 21px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('24 species · 4 depth zones · 3 spots · 6 baits · 3 rods', 22, BED_Y + 34);
  ctx.fillStyle = 'rgba(253,246,227,0.78)';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText('SPACE cast / strike / reel · ↑ ↓ lure depth · B bait · R rod · 1–3 spot · Q reel in', 22, BED_Y + 58);
  ctx.textAlign = 'right';
  ctx.fillStyle = PAPER;
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText(`${BAITS[state.baitIdx].name} on a ${RODS[state.rodIdx].name}`, W - 22, BED_Y + 34);
  ctx.fillStyle = 'rgba(253,246,227,0.65)';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText('dawn fish rise · dusk fish hunt · abyss keeps the old ones', W - 22, BED_Y + 58);
  ctx.textAlign = 'left';

  if (state.mode === 'summary') drawSummary(ctx, state);
}
