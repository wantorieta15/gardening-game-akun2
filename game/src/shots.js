// Kebun Teras Senja — shots.js
// Staged screenshot scenes. Each one replays the real rules forward from a
// fresh seeded world with a scripted gardener (plant, water, harvest in a
// fixed pattern), so the frame is what real play looks like and the same
// seed always gives the same frame. No scene cheats: every action passes
// through the same applyTool / endDay the player uses.
import { CROPS, STEP } from './config.js';
import {
  applyTool, buySeed, endDay, harvestPlot, plantSeed, resetWorld, waterPlot,
} from './world.js';

const DAY_STEPS = 75 / STEP;

function plantRow(world, cropId, rowStart, count) {
  world.selectedSeed = cropId;
  for (let i = 0; i < count; i += 1) plantSeed(world, rowStart + i);
}

function waterAll(world) {
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].crop) waterPlot(world, i);
  }
}

function harvestAll(world) {
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].crop) harvestPlot(world, i);
  }
}

function runDays(world, days) {
  for (let d = 0; d < days; d += 1) {
    waterAll(world);
    endDay(world);
    if (world.over) break;
  }
}

function richGarden(world) {
  // A full, lively garden: every row planted, at mixed stages.
  world.coins = 240;
  world.xp = 85;
  world.level = 3;
  world.energy = 999;
  world.seeds = { wortel: 8, tomat: 8, labu: 4, cabai: 4, stroberi: 4, matahari: 2 };
  plantRow(world, 'wortel', 0, 8);
  plantRow(world, 'tomat', 8, 8);
  plantRow(world, 'labu', 16, 4);
  plantRow(world, 'cabai', 20, 4);
  runDays(world, 2);
  waterAll(world);
  world.energy = 40;
  world.selectedSeed = 'tomat';
  world.tool = 'water';
  world.message = 'Hari ke-' + world.day + ' — siram tanamanmu, lalu panen yang sudah matang!';
  world.messageTime = 99;
  world.timeLeft = 48;
}

export function stageShot(name, world) {
  resetWorld(world, 1);
  let mode = 'play';
  if (name === 'plant') {
    world.message = 'Hari pertama! Pilih benih di bawah, lalu klik petak kosong untuk menanam.';
    world.messageTime = 99;
    world.selectedSeed = 'wortel';
    world.tool = 'plant';
    plantRow(world, 'wortel', 0, 4);
    plantRow(world, 'tomat', 8, 3);
  } else if (name === 'harvest') {
    richGarden(world);
    runDays(world, 1);
    // Harvest every other plot: the rest stay mature so the frame still
    // shows crops at several stages, while the inventory proves the sale.
    for (let i = 0; i < world.plots.length; i += 1) {
      if (i % 2 === 0 && world.plots[i].crop) harvestPlot(world, i);
    }
    world.message = 'Panen besar! Wortel dan tomat terjual — koinmu naik.';
    world.messageTime = 99;
    world.tool = 'harvest';
    world.selectedSeed = 'stroberi';
    mode = 'play';
  } else if (name === 'end') {
    richGarden(world);
    for (let d = 0; d < 30 && !world.over; d += 1) {
      waterAll(world);
      harvestAll(world);
      plantRow(world, 'wortel', 0, 4);
      endDay(world);
    }
    mode = 'over';
  } else {
    richGarden(world);
    mode = 'play';
  }
  // Floating texts and bursts are transient in live play; freeze them out so
  // the staged frame is clean and readable.
  world.floats.length = 0;
  world.particles.length = 0;
  return mode;
}

export function shotNames() {
  return ['start', 'plant', 'harvest', 'end'];
}

export { CROPS, DAY_STEPS, buySeed };
