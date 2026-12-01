// Kebun Teras Senja — input.js
// Mouse and keyboard both feed the same actions: clicking a plot applies the
// current tool (or the smart action), keys 1-6 pick seeds, Q/W/E pick tools,
// Space ends the day, R restarts, M toggles sound. Coordinates are scaled
// from the displayed canvas size back to the 1280x800 view.
import { CROPS } from './config.js';
import { hitAt } from './render.js';
import {
  TOOL_HARVEST, TOOL_PLANT, TOOL_WATER, applyTool, buySeed, endDay,
} from './world.js';

export function createInput(world, audio, onRestart) {
  const input = { mouse: { x: 0, y: 0 }, hoverPlot: -1, hoverSeed: -1 };
  input.toView = function toView(canvas, clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) * (1280 / rect.width),
      y: (clientY - rect.top) * (800 / rect.height),
    };
  };
  input.handleClick = function handleClick(x, y) {
    const hit = hitAt(world, x, y);
    if (!hit) return;
    if (hit.kind === 'plot') { applyTool(world, hit.index); return; }
    if (hit.kind === 'seed') {
      const crop = CROPS[hit.index];
      if (hit.buy) { buySeed(world, crop.id); return; }
      if (world.level >= crop.unlockLevel) {
        world.selectedSeed = crop.id;
        world.tool = TOOL_PLANT;
      }
      return;
    }
    if (hit.kind === 'tool') { world.tool = hit.tool; return; }
    if (hit.kind === 'endday') endDay(world);
  };
  input.handleKey = function handleKey(key) {
    const k = key.toLowerCase();
    for (let i = 0; i < CROPS.length; i += 1) {
      if (k === CROPS[i].key && world.level >= CROPS[i].unlockLevel) {
        world.selectedSeed = CROPS[i].id;
        world.tool = TOOL_PLANT;
        return true;
      }
    }
    if (k === 'q') { world.tool = TOOL_PLANT; return true; }
    if (k === 'w') { world.tool = TOOL_WATER; return true; }
    if (k === 'e') { world.tool = TOOL_HARVEST; return true; }
    if (k === ' ') { endDay(world); return true; }
    if (k === 'r') { onRestart(); return true; }
    if (k === 'm') { audio.toggleMute(); return true; }
    return false;
  };
  input.handleMove = function handleMove(x, y) {
    input.mouse.x = x;
    input.mouse.y = y;
    const hit = hitAt(world, x, y);
    input.hoverPlot = hit && hit.kind === 'plot' ? hit.index : -1;
    input.hoverSeed = hit && hit.kind === 'seed' ? hit.index : -1;
  };
  return input;
}
