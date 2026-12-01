// Kebun Teras Senja — config.js
// Every tunable number of the game lives here: crops, seasons, economy, day length.
// No other file hard-codes a crop price or a growth time.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;
export const STEP = 1 / 60;
export const DAY_SECONDS = 75;
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;
export const GOAL_COINS = 600;
export const START_COINS = 60;
export const START_ENERGY = 100;
export const COST_PLANT = 5;
export const COST_WATER = 3;
export const COST_HARVEST = 4;
export const COST_PEST = 4;
export const ROWS = 3;
export const COLS = 8;
export const PLOTS = ROWS * COLS;

// Seasons: four 7-day mini-seasons inside one 28-day growing season.
export const SEASONS = [
  { id: 'semi', name: 'Musim Semi', color: '#7ec850', skyTop: '#8fd3f4', skyBottom: '#fdf6d8', bonusCrop: 'wortel' },
  { id: 'panas', name: 'Musim Panas', color: '#f4a259', skyTop: '#6ec6ff', skyBottom: '#fff3b0', bonusCrop: 'tomat' },
  { id: 'gugur', name: 'Musim Gugur', color: '#d97b29', skyTop: '#f7b267', skyBottom: '#ffe8c2', bonusCrop: 'labu' },
  { id: 'dingin', name: 'Musim Dingin', color: '#7fb3d5', skyTop: '#a8c8e8', skyBottom: '#eef4fb', bonusCrop: 'stroberi' },
];

// Crops: growDays is watered days to maturity; yield is base harvest count;
// sell is coins per unit; unlockLevel gates the seed shop.
export const CROPS = [
  { id: 'wortel', name: 'Wortel Senja', key: '1', seedCost: 4, growDays: 2, yield: 3, sell: 6, unlockLevel: 1, season: 'semi', sprout: '#7ec850', leaf: '#3e9b4f', fruit: '#ff8c42', shape: 'carrot' },
  { id: 'tomat', name: 'Tomat Jingga', key: '2', seedCost: 6, growDays: 3, yield: 4, sell: 7, unlockLevel: 1, season: 'panas', sprout: '#8fd694', leaf: '#2f7d32', fruit: '#e63946', shape: 'tomato' },
  { id: 'labu', name: 'Labu Madu', key: '3', seedCost: 9, growDays: 4, yield: 2, sell: 18, unlockLevel: 1, season: 'gugur', sprout: '#a8d97a', leaf: '#4c9a2a', fruit: '#f4a259', shape: 'pumpkin' },
  { id: 'cabai', name: 'Cabai Api', key: '4', seedCost: 8, growDays: 3, yield: 5, sell: 8, unlockLevel: 2, season: 'panas', sprout: '#9be15d', leaf: '#2e7d32', fruit: '#d62828', shape: 'chili' },
  { id: 'stroberi', name: 'Stroberi Embun', key: '5', seedCost: 12, growDays: 4, yield: 4, sell: 14, unlockLevel: 3, season: 'dingin', sprout: '#b5e48c', leaf: '#40916c', fruit: '#ef476f', shape: 'berry' },
  { id: 'matahari', name: 'Matahari Kuning', key: '6', seedCost: 15, growDays: 5, yield: 2, sell: 30, unlockLevel: 4, season: 'semi', sprout: '#c8e64a', leaf: '#588157', fruit: '#ffd60a', shape: 'sunflower' },
];

export function cropById(id) {
  for (let i = 0; i < CROPS.length; i += 1) if (CROPS[i].id === id) return CROPS[i];
  return null;
}

export function seasonOfDay(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return SEASONS[index];
}

export function seasonBonus(crop, day) {
  return crop.season === seasonOfDay(day).id ? 1 : 0;
}

// XP needed to reach the next level (level n needs n * 60 total XP).
export function xpForLevel(level) {
  return level * 60;
}
