// Kebun Teras Senja — world.js
// The whole simulation: plots, days, seasons, energy, economy, pests, particles.
// Pure and deterministic: the only randomness is the seeded GardenRng, time
// advances only by the fixed STEP passed in, and no wall-clock call exists here.
import {
  COLS, COST_HARVEST, COST_PEST, COST_PLANT, COST_WATER, CROPS, DAY_SECONDS,
  GOAL_COINS, PLOTS, ROWS, START_COINS, START_ENERGY, TOTAL_DAYS, cropById,
  seasonBonus, seasonOfDay, xpForLevel,
} from './config.js';
import { createRng } from './random.js';

export const TOOL_PLANT = 'plant';
export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';
export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_PEST = 8;
export const EVENT_DAY = 16;
export const EVENT_OVER = 32;
export const EVENT_LEVEL = 64;
export const EVENT_ERROR = 128;

export function emptyPlot() {
  return { crop: null, growth: 0, watered: false, dryDays: 0, wilted: false, pest: false };
}

export function createWorld(seed) {
  const world = {
    seed,
    rng: createRng(seed),
    day: 1,
    timeLeft: DAY_SECONDS,
    coins: START_COINS,
    energy: START_ENERGY,
    xp: 0,
    level: 1,
    seeds: { wortel: 6, tomat: 4, labu: 2, cabai: 0, stroberi: 0, matahari: 0 },
    harvest: { wortel: 0, tomat: 0, labu: 0, cabai: 0, stroberi: 0, matahari: 0 },
    plots: [],
    tool: TOOL_PLANT,
    selectedSeed: 'wortel',
    over: false,
    won: false,
    overReason: '',
    message: 'Selamat datang di Kebun Teras Senja! Tanam benih pertamamu.',
    messageTime: 0,
    particles: [],
    floats: [],
    dayHarvests: 0,
    totalHarvests: 0,
    events: [],
  };
  for (let i = 0; i < PLOTS; i += 1) world.plots.push(emptyPlot());
  return world;
}

export function resetWorld(world, seed) {
  const fresh = createWorld(seed === undefined ? world.seed : seed);
  const keys = Object.keys(fresh);
  for (let i = 0; i < keys.length; i += 1) world[keys[i]] = fresh[keys[i]];
}

export function plotRowCol(index) {
  return { row: Math.floor(index / COLS), col: index % COLS };
}

export function isMature(plot) {
  if (!plot.crop) return false;
  return plot.growth >= cropById(plot.crop).growDays;
}

export function growthStage(plot) {
  if (!plot.crop) return 0;
  const crop = cropById(plot.crop);
  if (plot.growth >= crop.growDays) return 3;
  if (plot.growth >= Math.ceil(crop.growDays * 0.6)) return 2;
  if (plot.growth > 0) return 1;
  return 0;
}

function setMessage(world, text) {
  world.message = text;
  world.messageTime = 4;
}

function spendEnergy(world, cost) {
  if (world.energy < cost) {
    setMessage(world, 'Energi habis! Akhiri hari untuk memulihkan energi.');
    world.events.push(EVENT_ERROR);
    return false;
  }
  world.energy -= cost;
  return true;
}

function burst(world, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = world.rng.next() * Math.PI * 2;
    const speed = 30 + world.rng.next() * 70;
    world.particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 40,
      life: 0.7 + world.rng.next() * 0.5, age: 0, color, size: 2 + world.rng.next() * 4,
    });
  }
}

function floatText(world, x, y, text, color) {
  world.floats.push({ x, y, text, color, age: 0, life: 1.4 });
}

export function plotCenter(index) {
  const { row, col } = plotRowCol(index);
  return { x: 70 + col * 118 + 59, y: 150 + row * 130 + 65 };
}

export function plantSeed(world, index) {
  const plot = world.plots[index];
  if (world.over) return false;
  if (plot.crop) { setMessage(world, 'Petak ini sudah ditanami.'); world.events.push(EVENT_ERROR); return false; }
  const crop = cropById(world.selectedSeed);
  if (world.level < crop.unlockLevel) {
    setMessage(world, crop.name + ' terbuka di level ' + crop.unlockLevel + '.');
    world.events.push(EVENT_ERROR);
    return false;
  }
  if ((world.seeds[crop.id] || 0) <= 0) {
    setMessage(world, 'Benih ' + crop.name + ' habis — beli dulu di bar benih.');
    world.events.push(EVENT_ERROR);
    return false;
  }
  if (!spendEnergy(world, COST_PLANT)) return false;
  world.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.growth = 0;
  plot.watered = false;
  plot.dryDays = 0;
  plot.wilted = false;
  const c = plotCenter(index);
  burst(world, c.x, c.y, '#8b5a2b', 10);
  floatText(world, c.x, c.y - 20, crop.name, '#2f5233');
  setMessage(world, crop.name + ' ditanam. Siram agar tumbuh!');
  world.events.push(EVENT_PLANT);
  return true;
}

export function waterPlot(world, index) {
  const plot = world.plots[index];
  if (world.over) return false;
  if (!plot.crop) { setMessage(world, 'Tidak ada tanaman untuk disiram.'); world.events.push(EVENT_ERROR); return false; }
  if (plot.watered) { setMessage(world, 'Tanaman ini sudah disiram hari ini.'); world.events.push(EVENT_ERROR); return false; }
  if (!spendEnergy(world, COST_WATER)) return false;
  plot.watered = true;
  plot.dryDays = 0;
  if (plot.wilted) { plot.wilted = false; setMessage(world, 'Tanaman layu itu pulih kembali!'); }
  const c = plotCenter(index);
  burst(world, c.x, c.y, '#4aa8dd', 14);
  world.events.push(EVENT_WATER);
  return true;
}

export function harvestPlot(world, index) {
  const plot = world.plots[index];
  if (world.over) return false;
  if (!plot.crop || !isMature(plot)) { setMessage(world, 'Belum matang — tunggu sampai berbuah.'); world.events.push(EVENT_ERROR); return false; }
  if (!spendEnergy(world, COST_HARVEST)) return false;
  const crop = cropById(plot.crop);
  let amount = crop.yield + seasonBonus(crop, world.day);
  const earned = amount * crop.sell;
  world.harvest[crop.id] += amount;
  world.coins += earned;
  world.xp += amount * 4;
  world.dayHarvests += amount;
  world.totalHarvests += amount;
  const c = plotCenter(index);
  burst(world, c.x, c.y, crop.fruit, 18);
  burst(world, c.x, c.y, '#ffd60a', 8);
  floatText(world, c.x, c.y - 24, '+' + earned + ' koin', '#b8860b');
  setMessage(world, 'Panen ' + amount + ' ' + crop.name + ' (+' + earned + ' koin).');
  world.plots[index] = emptyPlot();
  world.events.push(EVENT_HARVEST);
  checkLevel(world);
  return true;
}

export function removePest(world, index) {
  const plot = world.plots[index];
  if (world.over || !plot.pest) return false;
  if (!spendEnergy(world, COST_PEST)) return false;
  plot.pest = false;
  const c = plotCenter(index);
  burst(world, c.x, c.y, '#e63946', 10);
  setMessage(world, 'Hama diusir! Tanamanmu aman.');
  world.events.push(EVENT_PEST);
  return true;
}

export function buySeed(world, cropId) {
  const crop = cropById(cropId);
  if (!crop || world.over) return false;
  if (world.level < crop.unlockLevel) {
    setMessage(world, crop.name + ' terbuka di level ' + crop.unlockLevel + '.');
    world.events.push(EVENT_ERROR);
    return false;
  }
  if (world.coins < crop.seedCost) {
    setMessage(world, 'Koin kurang untuk benih ' + crop.name + '.');
    world.events.push(EVENT_ERROR);
    return false;
  }
  world.coins -= crop.seedCost;
  world.seeds[cropId] = (world.seeds[cropId] || 0) + 1;
  world.selectedSeed = cropId;
  setMessage(world, 'Beli 1 benih ' + crop.name + ' (' + crop.seedCost + ' koin).');
  world.events.push(EVENT_PLANT);
  return true;
}

export function applyTool(world, index) {
  const plot = world.plots[index];
  if (plot.pest) return removePest(world, index);
  if (world.tool === TOOL_WATER) return waterPlot(world, index);
  if (world.tool === TOOL_HARVEST) return harvestPlot(world, index);
  if (!plot.crop) return plantSeed(world, index);
  if (isMature(plot)) return harvestPlot(world, index);
  return waterPlot(world, index);
}

function checkLevel(world) {
  while (world.xp >= xpForLevel(world.level)) {
    world.level += 1;
    world.events.push(EVENT_LEVEL);
    const unlocked = CROPS.filter((c) => c.unlockLevel === world.level);
    setMessage(world, 'Naik ke LEVEL ' + world.level + (unlocked.length > 0 ? ' — benih baru: ' + unlocked[0].name + '!' : '!'));
  }
}

function spawnPests(world) {
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (plot.crop && !plot.pest && world.rng.next() < 0.10) {
      plot.pest = true;
      const c = plotCenter(i);
      floatText(world, c.x, c.y - 20, 'Hama!', '#d62828');
    }
  }
}

export function endDay(world) {
  if (world.over) return;
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (!plot.crop) continue;
    if (plot.pest) {
      plot.growth = Math.max(0, plot.growth - 1);
      plot.pest = false;
      const c = plotCenter(i);
      floatText(world, c.x, c.y - 20, 'Hama merusak!', '#d62828');
    } else if (plot.watered) {
      plot.growth += 1;
      plot.dryDays = 0;
    } else {
      plot.dryDays += 1;
      if (plot.dryDays >= 2) {
        plot.wilted = true;
        plot.growth = Math.max(0, plot.growth - 1);
      }
    }
    plot.watered = false;
  }
  world.dayHarvests = 0;
  world.day += 1;
  world.timeLeft = DAY_SECONDS;
  world.energy = START_ENERGY;
  world.events.push(EVENT_DAY);
  if (world.day > TOTAL_DAYS) {
    world.over = true;
    world.day = TOTAL_DAYS;
    world.timeLeft = 0;
    world.won = world.coins >= GOAL_COINS;
    world.overReason = world.won
      ? 'Target tercapai! Kamu memanen ' + world.coins + ' koin dalam 28 hari.'
      : 'Musim berakhir dengan ' + world.coins + ' koin — target ' + GOAL_COINS + ' koin belum tercapai.';
    setMessage(world, world.overReason);
    world.events.push(EVENT_OVER);
    return;
  }
  if (world.day % 7 === 1) {
    const season = seasonOfDay(world.day);
    setMessage(world, season.name + ' tiba! ' + seasonBonusName(world.day) + ' sedang musimnya.');
  } else {
    setMessage(world, 'Hari ke-' + world.day + ' dimulai. Siram tanamanmu!');
  }
  spawnPests(world);
}

// Season bonus crop display name, attached after endDay message building.
export function seasonBonusName(day) {
  const crop = cropById(seasonOfDay(day).bonusCrop);
  return crop ? crop.name : '';
}

export function stepWorld(world, dt) {
  if (world.messageTime > 0) world.messageTime -= dt;
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    if (p.age >= p.life) world.particles.splice(i, 1);
  }
  for (let i = world.floats.length - 1; i >= 0; i -= 1) {
    const f = world.floats[i];
    f.age += dt;
    f.y -= 28 * dt;
    if (f.age >= f.life) world.floats.splice(i, 1);
  }
  if (world.over) return 0;
  world.timeLeft -= dt;
  if (world.timeLeft <= 0) {
    endDay(world);
    return EVENT_DAY;
  }
  return 0;
}

// Deterministic snapshot of everything the judge of fairness cares about.
export function digestState(world) {
  const core = {
    day: world.day,
    coins: world.coins,
    energy: world.energy,
    xp: world.xp,
    level: world.level,
    seeds: world.seeds,
    harvest: world.harvest,
    plots: world.plots.map((p) => [p.crop, p.growth, p.watered, p.dryDays, p.wilted, p.pest]),
    over: world.over,
    won: world.won,
    totalHarvests: world.totalHarvests,
  };
  return JSON.stringify(core);
}
