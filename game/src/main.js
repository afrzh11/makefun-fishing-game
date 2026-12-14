// Ember Tide — a lantern-lit fishing game.
// Hold to charge a cast, release to throw the line; wait for the bite, hook
// it, then reel the fish in without snapping the line. Every catch is counted
// in the log, the day is worth what the log says, and the tackle shop turns
// coins into a better rod, lure and lantern before tomorrow's quota.

import { SPECIES, makeCatch, rollFish, formatWeight } from './fish.js';
import { SHOP_ITEMS, nextPrice } from './shop.js';
import { sfx } from './audio.js';
import { drawScene, WATER_Y } from './render.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);

// Deterministic rng for staged screenshots (?seed=), live randomness otherwise.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = params.has('seed') ? mulberry32(Number(params.get('seed')) || 1) : Math.random;

const DAY_START = 6 * 60;      // 06:00
const DAY_END = 20 * 60;       // 20:00, lantern light after that
const CAST_MINUTES = 22;       // each cast and fight eats the day

const state = {
  phase: 'aim',                // aim | cast | wait | bite | reel | caught | dayend
  charging: false,
  power: 0,
  powerDir: 1,
  castDepth: 0.4,
  lineEnd: null,               // where the line meets bobber or fish
  bobberFrom: null,
  bobberTo: null,
  castT: 0,
  waitTimer: 0,
  biteTimer: 0,
  nibbles: 0,
  hooked: null,                // the fish on the line while reeling
  tension: 0,
  reelProgress: 0,
  surgeTimer: 0,
  surging: false,
  holding: false,
  coins: 25,
  catchCount: 0,
  log: [],                     // every counted catch, in order
  lastCatch: null,
  caughtTimer: 0,
  day: 1,
  clockMinutes: 9 * 60 + 20,
  quota: 120,
  upgrades: { rod: 0, lure: 0, lantern: 0 },
  shopOpen: false,
  message: '',
  messageUntil: 0,
  muted: false,
  streak: 0,
  bestStreak: 0,
  quest: { target: 8, done: false },
  particles: [],
  ripples: [],
  ambientFish: Array.from({ length: 9 }, (_, i) => ({
    x: 380 + rng() * 820,
    y: WATER_Y + 70 + rng() * 170,
    size: 13 + rng() * 20,
    dir: rng() > 0.5 ? 1 : -1,
    speed: 0.25 + rng() * 0.5,
    phase: i * 1.37,
  })),
};

let now = 0;
function say(message, seconds = 3.2) {
  state.message = message;
  state.messageUntil = now + seconds;
}

function splash(x, count = 16, spread = 90) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x: x + (rng() - 0.5) * 26,
      y: WATER_Y + 4,
      vx: (rng() - 0.5) * spread,
      vy: -(60 + rng() * 150),
      r: 1.6 + rng() * 2.8,
      life: 0.7 + rng() * 0.5,
    });
  }
  state.ripples.push({ x, radius: 8, life: 1 });
}

// ---- the cast --------------------------------------------------------------

function beginCharge() {
  if (state.phase !== 'aim' || state.shopOpen) return;
  state.charging = true;
  state.power = 0;
  state.powerDir = 1;
}

function releaseCast() {
  if (!state.charging) return;
  state.charging = false;
  state.phase = 'cast';
  state.castT = 0;
  state.castDepth = 0.12 + state.power * 0.8;
  const landX = 470 + state.power * 430;             // shallow reeds → deep middle
  state.bobberFrom = { x: 372, y: 268 };
  state.bobberTo = { x: landX, y: WATER_Y + 4 };
  state.lineEnd = { ...state.bobberFrom };
  sfx.cast();
}

function landBobber() {
  state.phase = 'wait';
  state.lineEnd = { ...state.bobberTo };
  const lantern = state.upgrades.lantern;
  state.waitTimer = Math.max(0.9, 2.6 + rng() * 3.4 - lantern * 0.55);
  state.nibbles = 0;
  splash(state.bobberTo.x, 12, 60);
  sfx.splash();
}

function startBite() {
  state.phase = 'bite';
  state.biteTimer = 1.15;                            // hook window
  splash(state.lineEnd.x, 8, 50);
  sfx.bite();
}

function missBite(reason) {
  state.streak = 0;
  state.phase = 'aim';
  state.lineEnd = null;
  state.clockMinutes += CAST_MINUTES;
  say(reason);
  checkDayEnd();
}

function hookFish() {
  if (state.phase !== 'bite') return;
  const golden = state.clockMinutes >= 17*60 && state.clockMinutes < 19*60+30;
  state.hooked = rollFish(rng, state.castDepth, state.upgrades.lure + (golden ? 1 : 0), state.upgrades.lantern);
  state.phase = 'reel';
  state.tension = 34;
  state.reelProgress = 4;
  state.surgeTimer = 1.4 + rng() * 1.6;
  state.surging = false;
  splash(state.lineEnd.x, state.hooked.species.tuna ? 40 : 22, state.hooked.species.tuna ? 190 : 120);
  sfx.hook();
  say(state.hooked.species.tuna
    ? `GIANT TUNA on the line — ${Math.round(state.hooked.weightKg)} kg of bluefin! Pulse the reel!`
    : `${state.hooked.name} on the line — reel it in!`, 3.2);
}

// ---- the fight ---------------------------------------------------------------

function updateReel(dt) {
  const fish = state.hooked;
  const rod = state.upgrades.rod;
  state.surgeTimer -= dt;
  if (state.surgeTimer <= 0) {
    state.surging = !state.surging;
    state.surgeTimer = state.surging ? 0.7 + rng() * 0.8 : 1.3 + rng() * 1.7;
    if (state.surging) splash(state.lineEnd.x, 10, 90);
  }
  const surge = state.surging ? fish.fight * 26 : fish.fight * 7;
  if (state.holding) {
    state.reelProgress += dt * (13 + rod * 4.5) * (state.surging ? 0.45 : 1);
    state.tension += dt * (17 + surge);
    if (rng() < dt * 14) sfx.reelTick();
  } else {
    state.tension -= dt * 30;
    state.reelProgress -= dt * fish.fight * 3.2;     // it takes line back
  }
  state.tension = Math.max(0, state.tension);
  state.reelProgress = Math.max(0, state.reelProgress);
  // the fish is dragged toward the pier as the reel fills
  const startX = state.bobberTo.x;
  state.lineEnd.x = startX - (startX - 392) * (state.reelProgress / 100);
  state.lineEnd.y = WATER_Y - 6 - Math.sin(now * 7) * 7;
  if (rng() < dt * 8) splash(state.lineEnd.x, 3, 70);

  const tensionLimit = 100 + rod * 6;
  if (state.tension >= tensionLimit) return snapLine();
  if (state.reelProgress >= 100) return landFish();
}

function snapLine() {
  state.streak = 0;
  const name = state.hooked.name;
  state.hooked = null;
  state.phase = 'aim';
  state.lineEnd = null;
  state.clockMinutes += CAST_MINUTES;
  sfx.snap();
  say(`The line snapped — the ${name} is gone. Ease off when it surges!`, 4);
  checkDayEnd();
}

function landFish() {
  const fish = state.hooked;
  state.hooked = null;
  state.streak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  fish.comboBonus = state.streak >= 3 ? (state.streak - 2) * 5 : 0;
  fish.value += fish.comboBonus;
  state.lastCatch = fish;
  state.log.push(fish);                              // counted in the log
  state.catchCount = state.log.length;
  state.coins += fish.value;
  if (!state.quest.done && state.catchCount >= state.quest.target) {
    state.quest.done = true;
    state.coins += 60;
    say('Harbour quest complete — 8 fish landed, +60 coins!', 4);
  }
  state.phase = 'caught';
  state.caughtTimer = 3.4;
  state.lineEnd = null;
  state.clockMinutes += CAST_MINUTES;
  splash(400, 26, 130);
  sfx.caught(fish.rarity);
  sfx.coin();
}

// ---- day cycle and shop -------------------------------------------------------

function checkDayEnd() {
  if (state.clockMinutes >= DAY_END && state.phase === 'aim') {
    state.phase = 'dayend';
    const worth = state.log.reduce((s, e) => s + e.value, 0);
    if (worth >= state.quota) state.coins += 40;
  }
}

function nextDay() {
  const worth = state.log.reduce((s, e) => s + e.value, 0);
  state.quota = worth >= state.quota ? state.quota + 45 : Math.max(70, state.quota - 25);
  state.day += 1;
  state.streak = 0;
  state.quest = { target: 8 + state.day, done: false };
  state.log = [];
  state.catchCount = 0;
  state.lastCatch = null;
  state.clockMinutes = DAY_START + 40;
  state.phase = 'aim';
  state.shopOpen = false;
  say(`Day ${state.day} — quota ${state.quota} coins. Tight lines!`, 4);
}

function buy(item) {
  const level = state.upgrades[item.id];
  const price = nextPrice(item, level);
  if (price === null) { say(`${item.name} is already top tier.`); sfx.denied(); return; }
  if (state.coins < price) { say(`Need ${price} coins for the ${item.name} — catch more fish!`); sfx.denied(); return; }
  state.coins -= price;
  state.upgrades[item.id] += 1;
  sfx.buy();
  say(`${item.name} upgraded to tier ${state.upgrades[item.id]}!`, 3.6);
}

// ---- input ---------------------------------------------------------------------

function pressDown() {
  if (state.shopOpen || state.phase === 'dayend') return;
  state.holding = true;
  if (state.phase === 'aim') beginCharge();
  else if (state.phase === 'bite') hookFish();
  else if (state.phase === 'caught') state.caughtTimer = Math.min(state.caughtTimer, 0.15);
}

function pressUp() {
  state.holding = false;
  if (state.charging) releaseCast();
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space') { e.preventDefault(); pressDown(); }
  else if (e.code === 'KeyS') {
    if (state.phase !== 'reel') state.shopOpen = !state.shopOpen;
  } else if (e.code === 'KeyM') {
    state.muted = sfx.toggleMute();
  } else if (e.code === 'Enter' && state.phase === 'dayend') {
    nextDay();
  } else if (['Digit1', 'Digit2', 'Digit3'].includes(e.code)) {
    const item = SHOP_ITEMS[Number(e.code.slice(-1)) - 1];
    if (state.shopOpen) buy(item);
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') pressUp();
});
canvas.addEventListener('pointerdown', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (1280 / rect.width);
  const y = (e.clientY - rect.top) * (720 / rect.height);
  if (state.shopOpen) {
    // clicking a shop row buys it; clicking elsewhere closes
    SHOP_ITEMS.forEach((item, i) => {
      const ry = 120 + 140 + i * 86;
      if (x > 336 && x < 944 && y > ry && y < ry + 72) buy(item);
    });
    if (!(x > 300 && x < 980 && y > 120 && y < 560)) state.shopOpen = false;
    return;
  }
  if (x > 968 && y > 498 && state.phase !== 'reel') { state.shopOpen = true; return; }
  pressDown();
});
window.addEventListener('pointerup', pressUp);

// ---- update loop -----------------------------------------------------------------

function update(dt) {
  if (state.charging) {
    state.power += state.powerDir * dt * 0.85;
    if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
  }
  if (state.phase === 'cast') {
    state.castT += dt / 0.85;
    const t = Math.min(1, state.castT);
    state.lineEnd.x = state.bobberFrom.x + (state.bobberTo.x - state.bobberFrom.x) * t;
    state.lineEnd.y = state.bobberFrom.y + (state.bobberTo.y - state.bobberFrom.y) * t
      - Math.sin(t * Math.PI) * 150;
    if (t >= 1) landBobber();
  } else if (state.phase === 'wait') {
    state.waitTimer -= dt;
    if (state.waitTimer < 1.1 && state.nibbles === 0) { state.nibbles = 1; sfx.nibble(); splash(state.lineEnd.x, 4, 36); }
    if (state.waitTimer <= 0) startBite();
  } else if (state.phase === 'bite') {
    state.biteTimer -= dt;
    if (state.biteTimer <= 0) missBite('Too slow — it spat the hook and slipped away.');
  } else if (state.phase === 'reel') {
    updateReel(dt);
  } else if (state.phase === 'caught') {
    state.caughtTimer -= dt;
    if (state.caughtTimer <= 0) {
      state.phase = 'aim';
      checkDayEnd();
    }
  }
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 520 * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0 && p.y < WATER_Y + 26);
  for (const r of state.ripples) { r.radius += dt * 46; r.life -= dt * 0.55; }
  state.ripples = state.ripples.filter((r) => r.life > 0);
}

let last = performance.now();
function frame(tms) {
  const dt = Math.min(0.05, (tms - last) / 1000);
  last = tms;
  now = tms / 1000;
  update(dt);
  drawScene(ctx, state, now);
  requestAnimationFrame(frame);
}

// ---- staged screenshots -------------------------------------------------------------
// ?shot=cover|cast|caught|shop&seed=1 stages a real game state (same code paths,
// same renderer) so the screenshots show the game at its most complete.

function stageShot(name) {
  const seedLog = [
    makeCatch(SPECIES[2], rng),   // Copper Carp
    makeCatch(SPECIES[4], rng),   // Lantern Koi
    makeCatch(SPECIES[1], rng),   // Reed Perch
    makeCatch(SPECIES[3], rng),   // Mist Trout
    makeCatch(SPECIES[5], rng),   // Dusk Catfish
    makeCatch(SPECIES[0], rng),   // Ember Minnow
  ];
  state.log = seedLog;
  state.catchCount = seedLog.length;
  state.coins = 25 + seedLog.reduce((s, e) => s + e.value, 0);
  state.upgrades = { rod: 1, lure: 1, lantern: 1 };
  state.streak = 4;
  state.bestStreak = 4;
  state.quest = { target: 8, done: false };
  state.clockMinutes = 17 * 60 + 42;

  if (name === 'cover') {
    // mid-fight: the giant bluefin tuna breaching on the line, counted log
    // and shop both visible
    state.phase = 'reel';
    state.hooked = makeCatch(SPECIES[10], rng);      // Giant Bluefin Tuna
    state.hooked.weightKg = 268;
    state.hooked.value = 965;
    state.bobberTo = { x: 860, y: WATER_Y + 4 };
    state.lineEnd = { x: 545, y: WATER_Y - 12 };
    state.tension = 74;
    state.reelProgress = 38;
    state.surging = true;
    splash(640, 34, 170);
    say('268 kg GIANT TUNA fighting — reel, ease off on the surge!', 30);
  } else if (name === 'cast') {
    state.phase = 'cast';
    state.power = 0.82;
    state.castDepth = 0.78;
    state.bobberFrom = { x: 372, y: 268 };
    state.bobberTo = { x: 823, y: WATER_Y + 4 };
    state.lineEnd = { x: 620, y: 190 };
    state.charging = false;
    say('A long cast into deep water — that is where the giant tuna cruise.', 30);
  } else if (name === 'caught') {
    const fish = makeCatch(SPECIES[10], rng);        // Giant Bluefin Tuna, landed
    fish.weightKg = 268; fish.value = 965;
    fish.comboBonus = 15; fish.value += 15; state.streak = 5;
    state.log.push(fish);
    state.catchCount = state.log.length;
    state.coins += fish.value;
    state.lastCatch = fish;
    state.phase = 'caught';
    state.caughtTimer = 999;
    splash(400, 24, 120);
  } else if (name === 'shop') {
    state.phase = 'aim';
    state.shopOpen = true;
    state.coins += 130;
  }
  // freeze staged states so the screenshot is the staged frame
  state.frozen = true;
}

if (params.has('shot')) {
  stageShot(params.get('shot'));
  const frozenUpdate = update;
  update = (dt) => { if (!state.frozen) frozenUpdate(dt); };
  drawScene(ctx, state, 12.5);
  window.__shotReady = true;
}
requestAnimationFrame(frame);
