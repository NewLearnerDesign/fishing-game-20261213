// Painting the lake: sky that carries the hour, layered hills, four readable
// depth zones, species-shaped fish, a dock, an angler and a bending rod.
// Everything is drawn from state each frame; nothing is an image asset.

import {
  LAKE_W, SURFACE_Y, BED_Y, DOCK_X, ROD_TIP, ZONES, RODS, BAITS,
  bedYAt, phaseAt,
} from './config.js';
import { speciesInZone } from './species.js';
import { hash01 } from './random.js';

// Light keyframes: dawn gold, midday blue, dusk ember. Colours blend with
// the clock so the lake visibly turns while you fish.
const LIGHT = [
  { at: 5.5, skyTop: '#2e4a7a', skyLow: '#f7b267', hillFar: '#5b7a99', hillNear: '#33526b', waterTop: '#2e7d9b', waterLow: '#123a5e', sun: '#ffd9a0', sunY: 252 },
  { at: 10, skyTop: '#4aa3df', skyLow: '#cdeffd', hillFar: '#7fb069', hillNear: '#386641', waterTop: '#35a7c9', waterLow: '#155e7a', sun: '#fff3b0', sunY: 84 },
  { at: 16, skyTop: '#5b8e7d', skyLow: '#f2e8a2', hillFar: '#6a994e', hillNear: '#2d4a32', waterTop: '#2a9d8f', waterLow: '#144552', sun: '#ffe9a8', sunY: 150 },
  { at: 19.5, skyTop: '#3b2d5c', skyLow: '#f4845f', hillFar: '#574b7a', hillNear: '#2b2340', waterTop: '#5e548e', waterLow: '#1d2440', sun: '#ffb38a', sunY: 268 },
];

function mixHex(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}

function lightAt(minutes) {
  const hour = minutes / 60;
  let i = 0;
  while (i < LIGHT.length - 2 && hour > LIGHT[i + 1].at) i++;
  const a = LIGHT[i];
  const b = LIGHT[i + 1];
  const t = Math.min(1, Math.max(0, (hour - a.at) / (b.at - a.at)));
  const out = { sunY: a.sunY + (b.sunY - a.sunY) * t };
  for (const key of ['skyTop', 'skyLow', 'hillFar', 'hillNear', 'waterTop', 'waterLow', 'sun']) {
    out[key] = mixHex(a[key], b[key], t);
  }
  return out;
}

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// One fish, drawn from its species row: body, forked tail, fin, eye and the
// pattern that makes a perch read differently from a koi at a glance.
export function drawFish(ctx, x, y, len, sp, dir = 1, alpha = 1, wiggle = 0) {
  const h = len * (sp.pattern === 'eel' ? 0.16 : 0.42);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  const bend = Math.sin(wiggle) * len * 0.05;

  // Tail.
  ctx.fillStyle = sp.body;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, bend * 0.4);
  ctx.lineTo(-len * 0.68, -h * 0.62 + bend);
  ctx.lineTo(-len * 0.6, bend * 0.6);
  ctx.lineTo(-len * 0.68, h * 0.62 + bend);
  ctx.closePath();
  ctx.fill();

  // Body.
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, sp.body);
  grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.46, 0);
  ctx.quadraticCurveTo(-len * 0.1, -h * 0.62, len * 0.3, -h * 0.3);
  ctx.quadraticCurveTo(len * 0.52, -h * 0.08, len * 0.52, 0);
  ctx.quadraticCurveTo(len * 0.52, h * 0.1, len * 0.28, h * 0.34);
  ctx.quadraticCurveTo(-len * 0.12, h * 0.6, -len * 0.46, 0);
  ctx.fill();

  // Pattern, clipped to the body.
  ctx.save();
  ctx.clip();
  if (sp.pattern === 'stripes') {
    ctx.fillStyle = 'rgba(20,40,30,0.35)';
    for (let i = 0; i < 4; i++) {
      const sx = -len * 0.28 + i * len * 0.18;
      ctx.beginPath();
      ctx.ellipse(sx, 0, len * 0.045, h * 0.55, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'spots' || sp.pattern === 'glow') {
    ctx.fillStyle = sp.pattern === 'glow' ? 'rgba(160,255,220,0.95)' : 'rgba(30,50,40,0.4)';
    for (let i = 0; i < 9; i++) {
      const sx = -len * 0.36 + hash01(i * 7 + len) * len * 0.78;
      const sy = (hash01(i * 13 + len) - 0.5) * h * 0.7;
      ctx.beginPath();
      ctx.arc(sx, sy, sp.pattern === 'glow' ? 2.6 : 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'patches') {
    ctx.fillStyle = 'rgba(255,246,220,0.55)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(-len * 0.2 + i * len * 0.24, (i % 2 ? -1 : 1) * h * 0.14, len * 0.09, h * 0.22, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.4;
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(-len * 0.34 + i * len * 0.13, -h * 0.24 + row * h * 0.24, len * 0.07, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
  }
  ctx.restore();

  // Dorsal fin, gill line, eye.
  ctx.fillStyle = sp.body;
  ctx.beginPath();
  ctx.moveTo(-len * 0.08, -h * 0.42);
  ctx.quadraticCurveTo(len * 0.08, -h * 0.78, len * 0.24, -h * 0.34);
  ctx.quadraticCurveTo(len * 0.05, -h * 0.3, -len * 0.08, -h * 0.42);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,50,0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, h * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#10222e';
  ctx.beginPath();
  ctx.arc(len * 0.4, -h * 0.12, Math.max(2, len * 0.045), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function pine(ctx, x, baseY, size, colour) {
  ctx.fillStyle = colour;
  ctx.fillRect(x - size * 0.04, baseY - size * 0.22, size * 0.08, size * 0.22);
  for (let i = 0; i < 3; i++) {
    const w = size * (0.62 - i * 0.15);
    const y = baseY - size * (0.18 + i * 0.26);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x, y - size * 0.42);
    ctx.lineTo(x + w / 2, y);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSky(ctx, state, light) {
  const grad = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  grad.addColorStop(0, light.skyTop);
  grad.addColorStop(1, light.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, LAKE_W, SURFACE_Y);

  // Sun with a soft halo; its column of light lands on the water later.
  const sunX = 700;
  const halo = ctx.createRadialGradient(sunX, light.sunY, 8, sunX, light.sunY, 130);
  halo.addColorStop(0, 'rgba(255,230,170,0.85)');
  halo.addColorStop(1, 'rgba(255,230,170,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 140, light.sunY - 140, 280, 280);
  ctx.fillStyle = light.sun;
  ctx.beginPath();
  ctx.arc(sunX, light.sunY, 30, 0, Math.PI * 2);
  ctx.fill();

  // Clouds drift slowly; birds cross at dawn and dusk.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 5; i++) {
    const cx = ((hash01(i * 31) * 1100 + state.clock * (4 + i)) % 1150) - 100;
    const cy = 42 + hash01(i * 17) * 110;
    for (const [dx, dy, r] of [[0, 0, 30], [34, 6, 22], [-34, 8, 20], [8, -12, 20]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, cy + dy, r * 1.5, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const phase = phaseAt(state.minutes);
  if (phase !== 'day') {
    ctx.strokeStyle = 'rgba(30,40,60,0.75)';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 6; i++) {
      const bx = ((hash01(i * 41) * 900 + state.clock * 22) % 1050) - 50;
      const by = 66 + hash01(i * 23) * 90 + Math.sin(state.clock * 2 + i) * 5;
      const flap = Math.sin(state.clock * 7 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by - flap);
      ctx.quadraticCurveTo(bx, by + 3, bx, by);
      ctx.quadraticCurveTo(bx, by + 3, bx + 11, by - flap);
      ctx.stroke();
    }
  }

  // Two hill layers and a pine treeline on the far shore.
  ctx.fillStyle = light.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y);
  for (let x = 0; x <= LAKE_W; x += 24) {
    ctx.lineTo(x, 238 - Math.sin(x * 0.006 + 1.2) * 42 - hash01(x) * 8);
  }
  ctx.lineTo(LAKE_W, SURFACE_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = light.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y);
  for (let x = 0; x <= LAKE_W; x += 24) {
    ctx.lineTo(x, 282 - Math.sin(x * 0.009 + 4) * 26 - hash01(x + 9) * 6);
  }
  ctx.lineTo(LAKE_W, SURFACE_Y);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 26; i++) {
    const x = 12 + i * 37 + hash01(i * 3) * 16;
    const base = 288 - Math.sin(x * 0.009 + 4) * 26;
    pine(ctx, x, base + 8, 34 + hash01(i * 7) * 30, light.hillNear);
  }
}

function drawWater(ctx, state, light) {
  const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, BED_Y);
  grad.addColorStop(0, light.waterTop);
  grad.addColorStop(1, light.waterLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE_Y, LAKE_W, BED_Y - SURFACE_Y);

  // Zone tints, dashed boundaries and labels: the depth map is the game.
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  for (const zone of ZONES) {
    ctx.fillStyle = zone.tint;
    ctx.fillRect(0, zone.top, LAKE_W, zone.bottom - zone.top);
    if (zone.top > SURFACE_Y) {
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.setLineDash([7, 8]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, zone.top);
      ctx.lineTo(LAKE_W, zone.top);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Sun column and surface sparkle.
  const shimmer = ctx.createLinearGradient(640, SURFACE_Y, 760, SURFACE_Y);
  shimmer.addColorStop(0, 'rgba(255,225,160,0)');
  shimmer.addColorStop(0.5, 'rgba(255,225,160,0.20)');
  shimmer.addColorStop(1, 'rgba(255,225,160,0)');
  ctx.fillStyle = shimmer;
  ctx.fillRect(640, SURFACE_Y, 120, BED_Y - SURFACE_Y);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 42; i++) {
    const x = hash01(i * 53) * LAKE_W;
    const y = SURFACE_Y + 3 + hash01(i * 29) * 16;
    const w = 10 + hash01(i * 11) * 26 + Math.sin(state.clock * 2 + i) * 4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.stroke();
  }
  // Light rays slanting into the shallows.
  ctx.fillStyle = 'rgba(255,240,200,0.06)';
  for (let i = 0; i < 5; i++) {
    const x = 430 + i * 105 + Math.sin(state.clock * 0.4 + i) * 8;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y);
    ctx.lineTo(x + 42, SURFACE_Y);
    ctx.lineTo(x - 30, SURFACE_Y + 190);
    ctx.lineTo(x - 78, SURFACE_Y + 190);
    ctx.closePath();
    ctx.fill();
  }

  // The shelving lakebed: short casts fish shallow water, long casts deep.
  ctx.fillStyle = 'rgba(24,44,52,0.85)';
  ctx.beginPath();
  ctx.moveTo(0, BED_Y);
  for (let x = 0; x <= LAKE_W; x += 16) ctx.lineTo(x, bedYAt(x));
  ctx.lineTo(LAKE_W, BED_Y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,220,170,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= LAKE_W; x += 16) {
    if (x === 0) ctx.moveTo(x, bedYAt(x));
    else ctx.lineTo(x, bedYAt(x));
  }
  ctx.stroke();
  // Weeds and rocks on the bed.
  for (let i = 0; i < 30; i++) {
    const x = 330 + hash01(i * 61) * 600;
    const y = bedYAt(x);
    ctx.strokeStyle = 'rgba(90,180,140,0.55)';
    ctx.lineWidth = 2.4;
    for (let blade = 0; blade < 3; blade++) {
      ctx.beginPath();
      ctx.moveTo(x + blade * 5 - 5, y);
      ctx.quadraticCurveTo(x + blade * 7 - 7, y - 22, x + blade * 9 - 9 + Math.sin(state.clock + i) * 4, y - 38 - hash01(i + blade) * 18);
      ctx.stroke();
    }
  }
}

function drawAmbientFish(ctx, state) {
  // The lake is stocked where you can see it: silhouettes cruise their home
  // zone, so choosing a depth is reading the water, not guessing.
  const minX = { surface: 60, shallows: 60, deep: 560, abyss: 760 };
  for (const zone of ZONES) {
    const species = speciesInZone(zone.id);
    for (let i = 0; i < 4; i++) {
      const sp = species[(i * 2 + zone.top) % species.length];
      const speed = 14 + hash01(i * 7 + zone.top) * 16;
      const span = LAKE_W - 70 - minX[zone.id];
      let x = (hash01(i * 19 + zone.top) * span + state.clock * speed) % (span * 2);
      const dir = x < span ? 1 : -1;
      if (dir < 0) x = span * 2 - x;
      const y = zone.top + 26 + hash01(i * 23 + zone.top) * (zone.bottom - zone.top - 52)
        + Math.sin(state.clock * 0.9 + i * 2.1) * 5;
      drawFish(ctx, minX[zone.id] + x, y, sp.len * 0.82, sp, dir, 0.5, state.clock * 5 + i);
    }
  }
}

function drawSpotDressing(ctx, state, light) {
  if (state.spotIdx === 0) {
    // Reed Bay: reed beds at both edges of the scene.
    ctx.strokeStyle = '#4e7a4a';
    ctx.lineWidth = 3;
    for (let i = 0; i < 34; i++) {
      const side = i < 17 ? 8 + i * 7 : LAKE_W - 130 + (i - 17) * 7;
      const hgt = 66 + hash01(i * 13) * 54;
      ctx.beginPath();
      ctx.moveTo(side, SURFACE_Y + 16);
      ctx.quadraticCurveTo(side + Math.sin(state.clock + i) * 5, SURFACE_Y - hgt * 0.6, side + 6, SURFACE_Y - hgt);
      ctx.stroke();
      ctx.fillStyle = '#7a5a38';
      ctx.fillRect(side + 3, SURFACE_Y - hgt, 5, 20);
    }
  } else if (state.spotIdx === 1) {
    // Pine Point: two big pines frame the cast.
    pine(ctx, 66, SURFACE_Y + 6, 190, light.hillNear);
    pine(ctx, LAKE_W - 44, SURFACE_Y + 6, 150, light.hillNear);
  } else {
    // Stone Jetty: stacked rocks shoulder into the deep water.
    ctx.fillStyle = '#71879c';
    for (let i = 0; i < 9; i++) {
      const x = LAKE_W - 196 + (i % 3) * 58;
      const y = SURFACE_Y - 14 + Math.floor(i / 3) * 34;
      ctx.beginPath();
      ctx.ellipse(x, y, 42 - Math.floor(i / 3) * 6, 24, hash01(i) * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.ellipse(LAKE_W - 162, SURFACE_Y - 32, 38, 12, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function rodTipNow(state) {
  // The rod bends with the fight; at rest it sways with the breeze.
  if (state.mode === 'fight' && state.hooked) {
    const bend = state.hooked.tension / 100;
    return { x: ROD_TIP.x + 44 * bend, y: ROD_TIP.y + 58 * bend };
  }
  if (state.mode === 'aim') return { x: ROD_TIP.x - 26, y: ROD_TIP.y - 30 - state.power * 26 };
  return { x: ROD_TIP.x, y: ROD_TIP.y + Math.sin(state.clock * 1.3) * 3 };
}

function drawDockAndAngler(ctx, state) {
  // Dock planks and posts.
  ctx.fillStyle = '#8a6642';
  ctx.fillRect(28, SURFACE_Y - 12, 292, 14);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let x = 44; x < 316; x += 34) ctx.fillRect(x, SURFACE_Y - 12, 3, 14);
  ctx.fillStyle = '#6e4f30';
  for (const x of [58, 168, 292]) ctx.fillRect(x, SURFACE_Y, 13, 92);
  // A bucket and a tackle box keep the dock honest.
  ctx.fillStyle = '#c94f4f';
  ctx.beginPath();
  ctx.moveTo(DOCK_X - 58, SURFACE_Y - 12);
  ctx.lineTo(DOCK_X - 52, SURFACE_Y - 38);
  ctx.lineTo(DOCK_X - 24, SURFACE_Y - 38);
  ctx.lineTo(DOCK_X - 18, SURFACE_Y - 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2e6f6a';
  rounded(ctx, DOCK_X + 26, SURFACE_Y - 34, 46, 22, 4);
  ctx.fill();

  // The angler: boots, coat, hat, and an arm that holds the rod.
  const ax = DOCK_X;
  const feet = SURFACE_Y - 12;
  ctx.strokeStyle = '#33424f';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax - 4, feet - 52);
  ctx.lineTo(ax - 12, feet);
  ctx.moveTo(ax + 6, feet - 52);
  ctx.lineTo(ax + 16, feet);
  ctx.stroke();
  ctx.fillStyle = '#e0a458'; // mustard coat
  ctx.beginPath();
  ctx.moveTo(ax - 17, feet - 48);
  ctx.quadraticCurveTo(ax - 20, feet - 96, ax - 6, feet - 104);
  ctx.lineTo(ax + 14, feet - 104);
  ctx.quadraticCurveTo(ax + 22, feet - 70, ax + 17, feet - 48);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2c49b'; // head
  ctx.beginPath();
  ctx.arc(ax + 4, feet - 118, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#386641'; // wide-brim hat
  ctx.beginPath();
  ctx.ellipse(ax + 4, feet - 128, 25, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(ax + 4, feet - 134, 14, 9, 0, Math.PI, 0);
  ctx.fill();
  const tip = rodTipNow(state);
  const grip = { x: ax + 34, y: feet - 74 };
  ctx.strokeStyle = '#d98e4a';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(ax + 12, feet - 92);
  ctx.quadraticCurveTo(ax + 30, feet - 84, grip.x, grip.y);
  ctx.stroke();
  // Rod: a tapered curve from grip through a mid point to the bent tip.
  ctx.strokeStyle = '#4a3520';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(grip.x - 16, grip.y + 12);
  ctx.quadraticCurveTo((grip.x + tip.x) / 2, (grip.y + tip.y) / 2 - 12, tip.x, tip.y);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo((grip.x + tip.x) / 2, (grip.y + tip.y) / 2 - 12);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  return tip;
}

function drawLineAndLure(ctx, state, tip) {
  const bait = BAITS[state.baitIdx];
  if (state.mode === 'aim') {
    // Dotted preview of the cast arc and its landing ring.
    const rod = RODS[state.rodIdx];
    const targetX = Math.min(918, 392 + state.power * 520 * rod.reach);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 1; i <= 14; i++) {
      const t = i / 15;
      const x = tip.x + (targetX - tip.x) * t;
      const y = tip.y + (SURFACE_Y - tip.y) * t - Math.sin(t * Math.PI) * 120;
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(targetX, SURFACE_Y + 5, 26, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }
  if (state.mode === 'ready' || state.mode === 'summary' || state.mode === 'caught') return;

  const target = state.mode === 'fight' && state.hooked
    ? { x: state.hooked.x, y: state.hooked.y }
    : state.lure;
  const tension = state.mode === 'fight' && state.hooked ? state.hooked.tension / 100 : 0.25;
  const sag = (1 - tension) * 46;
  ctx.strokeStyle = tension > 0.85 ? 'rgba(255,120,110,0.95)' : 'rgba(255,255,255,0.9)';
  ctx.lineWidth = state.mode === 'fight' ? 2.4 : 1.7;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag, target.x, target.y);
  ctx.stroke();

  if (state.mode === 'wait' || state.mode === 'bite') {
    // Bobber on the surface, bait hanging below it in the chosen zone.
    const dip = state.mode === 'bite' ? 13 : state.nibbleT > 0 ? 6 : Math.sin(state.clock * 2.4) * 2.4;
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(state.lure.x, SURFACE_Y + dip);
    ctx.lineTo(state.lure.x, state.lure.y);
    ctx.stroke();
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.arc(state.lure.x, SURFACE_Y + dip, 9, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(state.lure.x, SURFACE_Y + dip, 9, 0, Math.PI);
    ctx.fill();
    if (state.mode === 'bite') {
      ctx.fillStyle = '#ffd60a';
      ctx.font = '900 54px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(90,40,0,0.85)';
      ctx.lineWidth = 7;
      ctx.strokeText('!', state.lure.x, SURFACE_Y - 34);
      ctx.fillText('!', state.lure.x, SURFACE_Y - 34);
    }
  }
  // The bait itself, glowing if it is the Glow Grub.
  if (state.mode !== 'fight') {
    if (bait.id === 'glow') {
      const glow = ctx.createRadialGradient(target.x, target.y, 2, target.x, target.y, 44);
      glow.addColorStop(0, 'rgba(157,255,176,0.8)');
      glow.addColorStop(1, 'rgba(157,255,176,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(target.x - 46, target.y - 46, 92, 92);
    }
    ctx.fillStyle = bait.colour;
    ctx.beginPath();
    ctx.ellipse(target.x, target.y, 8, 5.5, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHookedFish(ctx, state) {
  if (state.mode === 'fight' && state.hooked) {
    const f = state.hooked;
    // A white ring and a bigger body: the fish on the end of the line is
    // the picture the whole game is judged by.
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(f.x, f.y, f.sp.len * 0.78, f.sp.len * 0.4, 0, 0, Math.PI * 2);
    ctx.stroke();
    drawFish(ctx, f.x, f.y, f.sp.len * 1.45, f.sp, -1, 1, state.clock * 11);
    if (f.runPhase === 'telegraph') {
      // The turn before the bolt: an arrow shows which way it will run.
      const dir = f.runDir;
      ctx.fillStyle = '#ffd60a';
      ctx.beginPath();
      const ax = f.x + dir * (f.sp.len * 0.85);
      ctx.moveTo(ax + dir * 20, f.y - 34);
      ctx.lineTo(ax - dir * 8, f.y - 46);
      ctx.lineTo(ax - dir * 8, f.y - 22);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (state.mode === 'caught' && state.lastCatch) {
    // The catch leaps beside the dock while the banner counts it.
    const t = Math.min(1, state.modeT / 1.1);
    const x = DOCK_X + 190 + t * 130;
    const y = SURFACE_Y - Math.sin(t * Math.PI) * 82;
    const sp = { body: state.lastCatch.colour, belly: '#fff6e0', pattern: 'spots', len: 74 };
    drawFish(ctx, x, y, 96, sp, 1, 1, state.clock * 9);
  }
}

export function drawScene(ctx, state) {
  const light = lightAt(state.minutes);
  drawSky(ctx, state, light);
  drawWater(ctx, state, light);
  drawAmbientFish(ctx, state);
  drawSpotDressing(ctx, state, light);

  // Ripples under bobber, splashes and leaping fish.
  ctx.lineWidth = 2;
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, r.life) * 0.65})`;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tip = drawDockAndAngler(ctx, state);
  drawLineAndLure(ctx, state, tip);
  drawHookedFish(ctx, state);

  // Zone labels last, on dark pills, so dock and reeds never swallow them.
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  for (const zone of ZONES) {
    const w = ctx.measureText(zone.name).width + 18;
    ctx.fillStyle = 'rgba(16,34,46,0.62)';
    ctx.beginPath();
    ctx.roundRect(10, zone.top + 7, w, 21, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillText(zone.name, 19, zone.top + 22);
  }

  for (const p of state.particles) {
    ctx.globalAlpha = Math.min(1, p.life * 2);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
