// Ember Tide tackle shop: what the day's catch can buy before tomorrow.
// Each upgrade has three tiers; prices rise, and the log panel always shows
// what the day was worth so the player can plan the next purchase.

export const SHOP_ITEMS = [
  {
    id: 'rod', key: '1', name: 'Emberwood Rod',
    blurb: 'Reels faster, line holds more tension',
    prices: [40, 95, 190],
  },
  {
    id: 'lure', key: '2', name: 'Glow Lure',
    blurb: 'Rarer fish rise to the bait',
    prices: [35, 85, 175],
  },
  {
    id: 'lantern', key: '3', name: 'Harbour Lantern',
    blurb: 'Bites come sooner, dusk fish bite too',
    prices: [30, 75, 150],
  },
];

export function nextPrice(item, level) {
  return level >= item.prices.length ? null : item.prices[level];
}

export function levelPips(level, max = 3) {
  return '●'.repeat(level) + '○'.repeat(Math.max(0, max - level));
}
