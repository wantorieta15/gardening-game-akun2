// Kebun Teras Senja — render.js
// Every pixel of the garden: sky, beds, crops at four growth stages, the
// gardener holding her watering can, the season calendar, seed and harvest
// inventories, and the day-end overlay. Pure drawing from world state.
import {
  COLS, CROPS, DAY_SECONDS, GOAL_COINS, ROWS, TOTAL_DAYS, VIEW_HEIGHT,
  VIEW_WIDTH, cropById, seasonOfDay, xpForLevel,
} from './config.js';
import { growthStage, isMature } from './world.js';

export const PLOT_X = 70;
export const PLOT_Y = 150;
export const CELL_W = 118;
export const CELL_H = 130;
export const PANEL_X = 1030;
export const SEED_Y = 560;
export const SEED_CARD_W = 150;
export const SEED_CARD_H = 128;

export function plotRect(index) {
  const row = Math.floor(index / COLS);
  const col = index % COLS;
  return { x: PLOT_X + col * CELL_W + 4, y: PLOT_Y + row * CELL_H + 4, w: CELL_W - 10, h: CELL_H - 10 };
}

export function seedCardRect(i) {
  return { x: 70 + i * 158, y: SEED_Y, w: SEED_CARD_W, h: SEED_CARD_H };
}

export function toolRect(i) {
  return { x: PANEL_X, y: 300 + i * 52, w: 180, h: 44 };
}

export const END_DAY_RECT = { x: PANEL_X, y: 470, w: 180, h: 52 };
export const HELP_RECT = { x: 70, y: 706, w: 940, h: 30 };

function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
export function hitAt(world, x, y) {
  for (let i = 0; i < world.plots.length; i += 1) {
    if (inside(plotRect(i), x, y)) return { kind: 'plot', index: i };
  }
  for (let i = 0; i < CROPS.length; i += 1) {
    const r = seedCardRect(i);
    if (inside(r, x, y)) {
      return { kind: 'seed', index: i, buy: y > r.y + r.h - 24 };
    }
  }
  const tools = ['plant', 'water', 'harvest'];
  for (let i = 0; i < tools.length; i += 1) {
    if (inside(toolRect(i), x, y)) return { kind: 'tool', tool: tools[i] };
  }
  if (inside(END_DAY_RECT, x, y)) return { kind: 'endday' };
  return null;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLeaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCrop(ctx, crop, stage, cx, cy, wilted) {
  const leafColor = wilted ? '#8a9a7b' : crop.leaf;
  const fruitColor = wilted ? '#b9a89a' : crop.fruit;
  ctx.save();
  ctx.translate(cx, cy);
  if (stage === 0) {
    drawLeaf(ctx, 0, 6, 16, -0.5, leafColor);
    drawLeaf(ctx, 0, 6, 16, 0.5, leafColor);
    ctx.fillStyle = leafColor;
    ctx.beginPath();
    ctx.arc(0, 2, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 1) {
    drawLeaf(ctx, -6, 4, 22, -0.9, leafColor);
    drawLeaf(ctx, 6, 4, 22, 0.9, leafColor);
    drawLeaf(ctx, 0, 0, 26, 0, leafColor);
    drawLeaf(ctx, -10, 8, 18, -1.4, leafColor);
    drawLeaf(ctx, 10, 8, 18, 1.4, leafColor);
  } else if (crop.shape === 'carrot') {
    drawLeaf(ctx, -8, -14, 26, -0.7, leafColor);
    drawLeaf(ctx, 8, -14, 26, 0.7, leafColor);
    drawLeaf(ctx, 0, -16, 28, 0, leafColor);
    ctx.fillStyle = fruitColor;
    ctx.beginPath();
    ctx.moveTo(-11, -8);
    ctx.lineTo(11, -8);
    ctx.lineTo(0, 22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d96f1e';
    ctx.beginPath();
    ctx.moveTo(-6, 2); ctx.lineTo(6, 2);
    ctx.moveTo(-4, 10); ctx.lineTo(4, 10);
    ctx.stroke();
  } else if (crop.shape === 'sunflower') {
    ctx.strokeStyle = leafColor;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 24);
    ctx.lineTo(0, -18);
    ctx.stroke();
    drawLeaf(ctx, -4, 8, 20, -1.2, leafColor);
    drawLeaf(ctx, 4, 12, 20, 1.2, leafColor);
    ctx.fillStyle = fruitColor;
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 15, -26 + Math.sin(a) * 15, 8, 4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6b4226';
    ctx.beginPath();
    ctx.arc(0, -26, 11, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawLeaf(ctx, -12, 6, 24, -0.8, leafColor);
    drawLeaf(ctx, 12, 6, 24, 0.8, leafColor);
    drawLeaf(ctx, 0, -2, 28, 0, leafColor);
    drawLeaf(ctx, -16, 14, 18, -1.3, leafColor);
    drawLeaf(ctx, 16, 14, 18, 1.3, leafColor);
    ctx.fillStyle = fruitColor;
    if (crop.shape === 'pumpkin') {
      ctx.beginPath();
      ctx.ellipse(0, 10, 20, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d97b29';
      ctx.beginPath();
      ctx.moveTo(0, -4); ctx.lineTo(0, 24);
      ctx.stroke();
    } else if (crop.shape === 'chili') {
      for (let i = -1; i <= 1; i += 1) {
        ctx.save();
        ctx.translate(i * 12, 8);
        ctx.rotate(i * 0.35);
        ctx.beginPath();
        ctx.ellipse(0, 6, 4.5, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (crop.shape === 'berry') {
      const spots = [[-10, 6], [8, 2], [0, 14], [-2, -2]];
      for (let i = 0; i < spots.length; i += 1) {
        ctx.beginPath();
        ctx.arc(spots[i][0], spots[i][1], 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(spots[i][0] - 2, spots[i][1] - 2, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = fruitColor;
      }
    } else {
      const spots = [[-11, 4], [10, 0], [0, 12]];
      for (let i = 0; i < spots.length; i += 1) {
        ctx.beginPath();
        ctx.arc(spots[i][0], spots[i][1], 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(spots[i][0] - 2.5, spots[i][1] - 2.5, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = fruitColor;
      }
    }
  }
  ctx.restore();
}

function drawGardener(ctx, x, y, tool) {
  ctx.save();
  ctx.translate(x, y);
  // legs + apron dress
  ctx.fillStyle = '#5b7c99';
  rr(ctx, -22, 52, 44, 46, 8);
  ctx.fill();
  ctx.fillStyle = '#f4d35e';
  rr(ctx, -22, 52, 44, 14, 6);
  ctx.fill();
  // arms: right arm holds the watering can
  ctx.strokeStyle = '#e8b88a';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-18, 8);
  ctx.lineTo(-30, 40);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(18, 8);
  ctx.lineTo(44, 30);
  ctx.stroke();
  // head + straw hat
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -18, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4d35e';
  ctx.beginPath();
  ctx.ellipse(0, -30, 34, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -30, 16, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#d62828';
  ctx.fillRect(-16, -32, 32, 5);
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath();
  ctx.arc(-7, -18, 2.2, 0, Math.PI * 2);
  ctx.arc(7, -18, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b3543f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -12, 7, 0.2, Math.PI - 0.2);
  ctx.stroke();
  // watering can in hand
  ctx.fillStyle = '#4aa8dd';
  rr(ctx, 36, 22, 34, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#2f7fb8';
  ctx.beginPath();
  ctx.moveTo(70, 28);
  ctx.lineTo(88, 40);
  ctx.lineTo(84, 48);
  ctx.lineTo(70, 38);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8fd3f4';
  ctx.beginPath();
  ctx.arc(90, 48, 4, 0, Math.PI * 2);
  ctx.arc(96, 54, 3, 0, Math.PI * 2);
  ctx.arc(84, 56, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2f7fb8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(36, 34, 12, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

function drawCalendar(ctx, world) {
  const x0 = 70;
  const y0 = 66;
  const cw = 40;
  ctx.fillStyle = '#2f5233';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('KALENDER MUSIM', x0, y0 - 8);
  ctx.textAlign = 'right';
  ctx.fillText('Hari ' + world.day + ' / ' + TOTAL_DAYS + '  •  ' + seasonOfDay(world.day).name, 1210, y0 - 8);
  for (let d = 1; d <= TOTAL_DAYS; d += 1) {
    const season = seasonOfDay(d);
    const x = x0 + (d - 1) * cw;
    ctx.fillStyle = season.color;
    ctx.globalAlpha = d < world.day ? 0.35 : 1;
    rr(ctx, x + 1, y0, cw - 2, 30, 5);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = d === world.day ? '#fff' : '#234d20';
    ctx.font = (d === world.day ? 'bold ' : '') + '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(d), x + cw / 2, y0 + 20);
    if (d === world.day) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.5;
      rr(ctx, x + 1, y0, cw - 2, 30, 5);
      ctx.stroke();
    }
    if (d % 7 === 1) {
      ctx.fillStyle = '#2f5233';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(season.name, x + 2, y0 + 44);
    }
  }
}

function drawHud(ctx, world) {
  ctx.fillStyle = '#2f5233';
  ctx.fillRect(0, 0, VIEW_WIDTH, 58);
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌻 Kebun Teras Senja', 24, 38);
  ctx.font = 'bold 18px sans-serif';
  ctx.fillStyle = '#ffd60a';
  ctx.fillText('◉ ' + world.coins + ' koin', 330, 37);
  ctx.fillStyle = '#fff8e7';
  ctx.font = '14px sans-serif';
  ctx.fillText('Target ' + GOAL_COINS + ' koin', 330, 54);
  // goal progress
  ctx.fillStyle = '#1d3a24';
  rr(ctx, 470, 18, 180, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#ffd60a';
  const prog = Math.min(1, world.coins / GOAL_COINS);
  rr(ctx, 470, 18, Math.max(14, 180 * prog), 14, 7);
  ctx.fill();
  ctx.fillStyle = '#fff8e7';
  ctx.font = '12px sans-serif';
  ctx.fillText(Math.round(prog * 100) + '% menuju target', 470, 48);
  // level + XP
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('Level ' + world.level, 690, 30);
  ctx.fillStyle = '#1d3a24';
  rr(ctx, 690, 36, 140, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#8fd694';
  rr(ctx, 690, 36, Math.max(10, 140 * ((world.xp - xpForLevel(world.level - 1)) / (xpForLevel(world.level) - xpForLevel(world.level - 1)))), 10, 5);
  ctx.fill();
  // energy
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('⚡ Energi ' + world.energy, 870, 30);
  ctx.fillStyle = '#1d3a24';
  rr(ctx, 870, 36, 140, 10, 5);
  ctx.fill();
  ctx.fillStyle = world.energy < 25 ? '#ef476f' : '#ffd60a';
  rr(ctx, 870, 36, Math.max(10, 140 * (world.energy / 100)), 10, 5);
  ctx.fill();
  // day timer (sun dial)
  const frac = world.timeLeft / DAY_SECONDS;
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('☀ ' + Math.ceil(world.timeLeft) + ' dtk', 1256, 30);
  ctx.fillStyle = '#1d3a24';
  rr(ctx, 1120, 36, 136, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#ffb703';
  rr(ctx, 1120, 36, Math.max(10, 136 * frac), 10, 5);
  ctx.fill();
  ctx.textAlign = 'left';
}

function drawBeds(ctx, world, hover) {
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    const r = plotRect(i);
    // wooden bed frame
    ctx.fillStyle = '#8b5a2b';
    rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10);
    ctx.fill();
    // soil: darker when watered, cracked when dry
    ctx.fillStyle = plot.watered ? '#5b3a1e' : '#7a4a21';
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (!plot.watered && plot.crop) {
      ctx.strokeStyle = '#4a2f16';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(r.x + 14, r.y + 20); ctx.lineTo(r.x + 26, r.y + 30);
      ctx.moveTo(r.x + 70, r.y + 16); ctx.lineTo(r.x + 60, r.y + 28);
      ctx.stroke();
    }
    if (plot.crop) {
      const crop = cropById(plot.crop);
      const stage = growthStage(plot);
      drawCrop(ctx, crop, stage, r.x + r.w / 2, r.y + r.h / 2 + 8, plot.wilted);
      if (plot.watered) {
        ctx.fillStyle = '#4aa8dd';
        ctx.beginPath();
        ctx.arc(r.x + r.w - 14, r.y + 14, 4, 0, Math.PI * 2);
        ctx.arc(r.x + r.w - 24, r.y + 20, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      if (plot.wilted && !plot.pest) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('LAYU — siram!', r.x + r.w / 2, r.y + 18);
      }
      if (isMature(plot) && !plot.pest) {
        ctx.fillStyle = '#ffd60a';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('★ PANEN ★', r.x + r.w / 2, r.y + 18);
      } else if (stage > 0 && !plot.pest) {
        ctx.fillStyle = '#fff8e7';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(crop.name + ' ' + plot.growth + '/' + crop.growDays, r.x + r.w / 2, r.y + r.h - 8);
      }
      if (plot.pest) {
        ctx.fillStyle = '#2b2b2b';
        ctx.beginPath();
        ctx.ellipse(r.x + 22, r.y + 24, 8, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#2b2b2b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(r.x + 16, r.y + 18); ctx.lineTo(r.x + 12, r.y + 12);
        ctx.moveTo(r.x + 28, r.y + 18); ctx.lineTo(r.x + 32, r.y + 12);
        ctx.stroke();
        ctx.fillStyle = '#d62828';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('! HAMA — klik !', r.x + r.w / 2, r.y + 18);
        if (isMature(plot)) {
          ctx.fillStyle = '#ffd60a';
          ctx.font = 'bold 12px sans-serif';
          ctx.fillText('★ PANEN ★', r.x + r.w / 2, r.y + r.h - 8);
        }
      }
    } else {
      ctx.fillStyle = '#a9805a';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('petak kosong', r.x + r.w / 2, r.y + r.h / 2 + 4);
    }
    if (hover === i) {
      ctx.strokeStyle = '#ffd60a';
      ctx.lineWidth = 3;
      rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10);
      ctx.stroke();
    }
  }
}

function drawSeedBar(ctx, world, hoverSeed) {
  ctx.fillStyle = '#2f5233';
  ctx.fillRect(0, SEED_Y - 14, VIEW_WIDTH, 160);
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BENIH (klik pilih • klik strip bawah untuk BELI)', 70, SEED_Y + 2);
  ctx.fillText('HASIL PANEN (terjual otomatis)', 1020, SEED_Y + 2);
  for (let i = 0; i < CROPS.length; i += 1) {
    const crop = CROPS[i];
    const r = seedCardRect(i);
    const locked = world.level < crop.unlockLevel;
    const selected = world.selectedSeed === crop.id;
    ctx.fillStyle = selected ? '#fff3b0' : '#fdf6d8';
    rr(ctx, r.x, r.y + 8, r.w, r.h, 10);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ffd60a';
      ctx.lineWidth = 3;
      rr(ctx, r.x, r.y + 8, r.w, r.h, 10);
      ctx.stroke();
    }
    if (hoverSeed === i) {
      ctx.strokeStyle = '#2f5233';
      ctx.lineWidth = 2;
      rr(ctx, r.x, r.y + 8, r.w, r.h, 10);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(r.x + 26, r.y + 58);
    ctx.scale(0.85, 0.85);
    drawCrop(ctx, crop, 3, 0, 0, false);
    ctx.restore();
    ctx.fillStyle = locked ? '#999' : '#2f5233';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, r.x + 10, r.y + 26);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#555';
    ctx.fillText('tumbuh ' + crop.growDays + ' hr • jual ' + crop.sell, r.x + 52, r.y + 56);
    ctx.fillText('musim: ' + crop.season, r.x + 52, r.y + 72);
    ctx.fillStyle = '#2f5233';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('Milik: ' + (world.seeds[crop.id] || 0) + '   [' + crop.key + ']', r.x + 12, r.y + 98);
    if (locked) {
      ctx.fillStyle = 'rgba(60,60,60,0.78)';
      rr(ctx, r.x, r.y + 8, r.w, r.h - 24, 10);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🔒 Level ' + crop.unlockLevel, r.x + r.w / 2, r.y + 60);
      ctx.textAlign = 'left';
    }
    ctx.fillStyle = '#2f5233';
    rr(ctx, r.x, r.y + r.h - 24, r.w, 24, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd60a';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BELI 1 • ' + crop.seedCost + ' koin', r.x + r.w / 2, r.y + r.h - 8);
    ctx.textAlign = 'left';
  }
  // harvest inventory panel
  const hx = 1020;
  ctx.fillStyle = '#fdf6d8';
  rr(ctx, hx, SEED_Y + 8, 190, SEED_CARD_H, 10);
  ctx.fill();
  let hy = SEED_Y + 30;
  let totalValue = 0;
  for (let i = 0; i < CROPS.length; i += 1) {
    const crop = CROPS[i];
    const n = world.harvest[crop.id] || 0;
    if (n > 0) {
      totalValue += n * crop.sell;
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(hx + 16, hy - 4, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2f5233';
      ctx.font = '12px sans-serif';
      ctx.fillText(crop.name + ' × ' + n, hx + 28, hy);
      hy += 17;
    }
  }
  if (totalValue === 0) {
    ctx.fillStyle = '#777';
    ctx.font = '12px sans-serif';
    ctx.fillText('Belum ada panen.', hx + 12, hy);
  }
}

function drawSidePanel(ctx, world) {
  ctx.fillStyle = '#fdf6d8';
  rr(ctx, PANEL_X - 8, 140, 196, 420, 12);
  ctx.fill();
  drawGardener(ctx, PANEL_X + 60, 195, world.tool);
  const tools = [
    { id: 'plant', label: '🌱 Tanam  [Q]' },
    { id: 'water', label: '💧 Siram  [W]' },
    { id: 'harvest', label: '🧺 Panen  [E]' },
  ];
  for (let i = 0; i < tools.length; i += 1) {
    const r = toolRect(i);
    const active = world.tool === tools[i].id;
    ctx.fillStyle = active ? '#2f5233' : '#e9e2c8';
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.fillStyle = active ? '#ffd60a' : '#2f5233';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(tools[i].label, r.x + r.w / 2, r.y + 29);
  }
  ctx.fillStyle = '#d62828';
  rr(ctx, END_DAY_RECT.x, END_DAY_RECT.y, END_DAY_RECT.w, END_DAY_RECT.h, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('🌙 Akhiri Hari [Spasi]', END_DAY_RECT.x + END_DAY_RECT.w / 2, END_DAY_RECT.y + 33);
  ctx.fillStyle = '#2f5233';
  ctx.font = '12px sans-serif';
  ctx.fillText('Benih aktif: ' + cropById(world.selectedSeed).name, PANEL_X + 90, 540);
  ctx.textAlign = 'left';
}

function drawCursorTool(ctx, world, mouse) {
  if (!mouse || world.over) return;
  const x = mouse.x;
  const y = mouse.y;
  if (world.tool === 'water') {
    ctx.fillStyle = '#4aa8dd';
    rr(ctx, x - 6, y - 14, 22, 14, 4);
    ctx.fill();
    ctx.fillStyle = '#2f7fb8';
    ctx.beginPath();
    ctx.moveTo(x + 16, y - 10);
    ctx.lineTo(x + 30, y - 2);
    ctx.lineTo(x + 28, y + 2);
    ctx.lineTo(x + 16, y - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8fd3f4';
    ctx.beginPath();
    ctx.arc(x + 32, y + 4, 2.5, 0, Math.PI * 2);
    ctx.arc(x + 36, y + 9, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (world.tool === 'plant') {
    ctx.fillStyle = '#7ec850';
    ctx.beginPath();
    ctx.arc(x, y - 6, 5, 0, Math.PI * 2);
    ctx.fill();
    drawLeaf(ctx, x, y - 2, 12, -0.5, '#3e9b4f');
    drawLeaf(ctx, x, y - 2, 12, 0.5, '#3e9b4f');
  } else {
    ctx.strokeStyle = '#8b5a2b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 14, y + 14);
    ctx.lineTo(x - 6, y + 6);
    ctx.stroke();
  }
}

export function renderGame(ctx, world, mouse, hoverPlot, hoverSeed) {
  const season = seasonOfDay(world.day);
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  sky.addColorStop(0, season.skyTop);
  sky.addColorStop(1, season.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  // hills
  ctx.fillStyle = '#8fce6e';
  ctx.beginPath();
  ctx.moveTo(0, 150);
  ctx.quadraticCurveTo(320, 110, 640, 150);
  ctx.quadraticCurveTo(960, 190, VIEW_WIDTH, 140);
  ctx.lineTo(VIEW_WIDTH, VIEW_HEIGHT);
  ctx.lineTo(0, VIEW_HEIGHT);
  ctx.closePath();
  ctx.fill();
  // sun
  const sunX = 1180 - (world.timeLeft / DAY_SECONDS) * 60;
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath();
  ctx.arc(sunX, 130, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,214,10,0.25)';
  ctx.beginPath();
  ctx.arc(sunX, 130, 40, 0, Math.PI * 2);
  ctx.fill();
  drawHud(ctx, world);
  drawCalendar(ctx, world);
  // message toast
  if (world.messageTime > 0 || world.message) {
    ctx.fillStyle = 'rgba(47,82,51,0.9)';
    rr(ctx, 70, 112, 940, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#fff8e7';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(world.message, 84, 130);
  }
  drawBeds(ctx, world, hoverPlot);
  drawSidePanel(ctx, world);
  drawSeedBar(ctx, world, hoverSeed);
  // footer hints
  ctx.fillStyle = '#2f5233';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Klik petak: tanam / siram / panen  •  1–6 pilih benih  •  Q/W/E alat  •  Spasi akhiri hari  •  R mulai ulang  •  M suara', 70, 734);
  ctx.fillText('Musim favorit: ' + seasonOfDay(world.day).bonusCrop + ' memberi +1 hasil panen hari ini.', 70, 756);
  // particles + floats
  for (let i = 0; i < world.particles.length; i += 1) {
    const p = world.particles[i];
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < world.floats.length; i += 1) {
    const f = world.floats[i];
    ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  drawCursorTool(ctx, world, mouse);
  if (world.over) {
    ctx.fillStyle = 'rgba(20,40,20,0.72)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.fillStyle = '#fdf6d8';
    rr(ctx, 340, 220, 600, 330, 16);
    ctx.fill();
    ctx.fillStyle = world.won ? '#2f7d32' : '#b3543f';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.won ? '🎉 MUSIM BERHASIL!' : '🍂 MUSIM BERAKHIR', 640, 290);
    ctx.fillStyle = '#2f5233';
    ctx.font = '16px sans-serif';
    const words = wrapText(world.overReason, 52);
    for (let i = 0; i < words.length; i += 1) ctx.fillText(words[i], 640, 330 + i * 24);
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('Koin akhir: ' + world.coins + '  •  Total panen: ' + world.totalHarvests + ' buah  •  Level ' + world.level, 640, 420);
    ctx.font = '16px sans-serif';
    ctx.fillText('Tekan R untuk berkebun lagi', 640, 470);
    ctx.fillText('Skor: ' + world.coins + ' koin', 640, 500);
    ctx.textAlign = 'left';
  }
}

function wrapText(text, width) {
  const words = text.split(' ');
  const lines = [''];
  for (let i = 0; i < words.length; i += 1) {
    if ((lines[lines.length - 1] + ' ' + words[i]).trim().length > width) lines.push(words[i]);
    else lines[lines.length - 1] = (lines[lines.length - 1] + ' ' + words[i]).trim();
  }
  return lines;
}
