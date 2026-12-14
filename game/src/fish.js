// Ember Tide fish table: every species that swims in the lake, how rare it is,
// what it weighs, what the market pays, and how hard it fights on the line.

export const SPECIES = [
  { name: 'Ember Minnow',   rarity: 'common',    weight: [0.1, 0.5],  price: 4,   fight: 0.25, color: '#f2a65a', belly: '#ffe3b3', depth: 0.25 },
  { name: 'Reed Perch',     rarity: 'common',    weight: [0.3, 1.1],  price: 7,   fight: 0.35, color: '#7fb069', belly: '#e6f2c8', depth: 0.35 },
  { name: 'Copper Carp',    rarity: 'common',    weight: [0.8, 2.6],  price: 10,  fight: 0.45, color: '#c97b4a', belly: '#f4cf9f', depth: 0.55 },
  { name: 'Mist Trout',     rarity: 'uncommon',  weight: [0.5, 1.8],  price: 16,  fight: 0.55, color: '#8ecae6', belly: '#eaf6fb', depth: 0.4 },
  { name: 'Lantern Koi',    rarity: 'uncommon',  weight: [0.7, 2.2],  price: 22,  fight: 0.5,  color: '#ff8c42', belly: '#fff3e0', depth: 0.3 },
  { name: 'Dusk Catfish',   rarity: 'uncommon',  weight: [1.5, 4.5],  price: 26,  fight: 0.7,  color: '#5e548e', belly: '#cdbfd8', depth: 0.8 },
  { name: 'Glass Pike',     rarity: 'rare',      weight: [1.2, 3.8],  price: 44,  fight: 0.85, color: '#90e0c0', belly: '#eafff5', depth: 0.5 },
  { name: 'Moonscale Bream',rarity: 'rare',      weight: [1.0, 3.0],  price: 52,  fight: 0.75, color: '#c9c6f5', belly: '#f4f2ff', depth: 0.65 },
  { name: 'Ember Sturgeon', rarity: 'rare',      weight: [3.0, 8.0],  price: 78,  fight: 1.0,  color: '#9d4edd', belly: '#e0aaff', depth: 0.85 },
  { name: 'The Old Lantern',rarity: 'legendary', weight: [6.0, 11.0], price: 220, fight: 1.3,  color: '#ffd166', belly: '#fff8e1', depth: 0.6 },
  // The giant of the deep water: a bluefin tuna heavier than the fisher,
  // worth a fortune at market and the hardest fight in the lake. It only
  // cruises the deepest casts, and rises most at golden hour.
  { name: 'Giant Bluefin Tuna', rarity: 'legendary', weight: [180, 320], price: 850, fight: 1.35,
    color: '#1d4e89', belly: '#e8f1f8', depth: 0.95, weightMul: 0.55, tuna: true },
];

export const RARITY_WEIGHT = { common: 100, uncommon: 42, rare: 13, legendary: 2.2 };
export const RARITY_COLOR = { common: '#d8dee9', uncommon: '#8ecae6', rare: '#c77dff', legendary: '#ffd166' };

// Roll which fish takes the bait. A longer cast reaches deeper water, a better
// lure and a brighter lantern both pull the table toward rarer fish.
export function rollFish(rng, castDepth, lureLevel, lanternLevel) {
  const luck = 1 + lureLevel * 0.55 + lanternLevel * 0.18;
  let total = 0;
  const weights = SPECIES.map((s) => {
    const depthFit = 1 - Math.min(0.85, Math.abs(s.depth - castDepth) * 1.15);
    const rareBoost = s.rarity === 'common' ? 1 : Math.pow(luck, s.rarity === 'legendary' ? 1.6 : 1);
    const w = RARITY_WEIGHT[s.rarity] * (s.weightMul ?? 1) * depthFit * rareBoost;
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return makeCatch(SPECIES[i], rng);
  }
  return makeCatch(SPECIES[0], rng);
}

// One concrete fish on the hook: species, rolled weight, market value.
export function makeCatch(species, rng) {
  const [lo, hi] = species.weight;
  const weightKg = lo + Math.pow(rng(), 1.4) * (hi - lo);
  const sizeBonus = 0.7 + 0.6 * ((weightKg - lo) / Math.max(0.01, hi - lo));
  return {
    species,
    name: species.name,
    rarity: species.rarity,
    weightKg,
    value: Math.max(1, Math.round(species.price * sizeBonus)),
    // capped so a 300 kg tuna is the hardest fight in the lake, not an
    // impossible one: pulse the reel, ease off on every surge
    fight: species.fight * (0.8 + Math.min(0.75, weightKg / (hi + 2))),
  };
}

export function formatWeight(kg) {
  if (kg < 1) return `${Math.round(kg * 1000)} g`;
  return kg >= 50 ? `${Math.round(kg)} kg` : `${kg.toFixed(2)} kg`;
}
