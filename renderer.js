import { BREATH, PACE, SAFE_FALL } from './engine.js';
import { actor, stamp } from './gnome-art.js';

const noise = (x, y) => ((Math.imul(x + 19, 374761393) ^ Math.imul(y + 37, 668265263)) >>> 0) % 101;
const palettes = [
  ['#191c30', '#262b3e', '#34433f', '#5c7950', '#91bb68'],
  ['#1b1b33', '#2d2945', '#3c3e50', '#74816b', '#b1c780'],
  ['#20223b', '#313552', '#4b4b58', '#789775', '#bbda90'],
  ['#1c2033', '#30374b', '#404a4b', '#6c8c72', '#a3cca2'],
  ['#211b30', '#332740', '#493a4a', '#887456', '#c0ae75'],
  ['#241d30', '#392e42', '#514141', '#9b7954', '#d6b876'],
  ['#211b34', '#342b48', '#48434c', '#7a956c', '#afd693'],
  ['#1e1b34', '#312b4a', '#494354', '#8b9275', '#c1d991'],
];

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.background = document.createElement('canvas');
    this.ground = document.createElement('canvas');
    this.art = {};
    const tiles = ['earth.webp', 'shale.webp', 'steel.webp'];
    for (const file of ['hollow.webp', 'cliffs.webp', 'gnome.png', 'home.png', 'lift.png', ...tiles]) {
      const image = new Image();
      image.onload = () => {
        this.art[file] = image;
        if (tiles.includes(file)) {
          const tile = document.createElement('canvas');
          tile.width = image.width; tile.height = image.height;
          const ctx = tile.getContext('2d');
          ctx.drawImage(image, 0, 0);
          this.art[file] = ctx.getImageData(0, 0, tile.width, tile.height);
          this.revision = -1;
        }
      };
      image.src = new URL(`./art/${file}`, import.meta.url);
    }
    this.particles = [];
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  }

  reset(game, index) {
    const { width: WIDTH, height: HEIGHT } = game;
    // Draw sprites in half-world-pixel detail; keep the editable terrain at collision resolution.
    this.canvas.width = WIDTH * 2; this.canvas.height = HEIGHT * 2;
    this.ctx.setTransform(2, 0, 0, 2, 0, 0);
    for (const canvas of [this.background, this.ground]) { canvas.width = WIDTH; canvas.height = HEIGHT; }
    this.ctx.imageSmoothingEnabled = false;
    this.revision = -1;
    this.particles = [];
    this.acting = new WeakMap();
    this.cameos = [];
    this.lastTick = game.tick;
    this.colors = palettes[index % palettes.length];
    // Anchor each outcrop's moss to its original surface. Digging exposes rock;
    // it must not shift the illustration or grow fresh grass inside a tunnel.
    this.rockDepth = new Uint16Array(game.terrain.length);
    for (let i = 0; i < game.terrain.length; i++) {
      this.rockDepth[i] = game.terrain[i] === 1
        ? (i >= WIDTH && game.terrain[i - WIDTH] === 1 ? this.rockDepth[i - WIDTH] + 1 : 0)
        : 64 + Math.floor(i / WIDTH);
    }
    const ctx = this.background.getContext('2d');
    ctx.textAlign = 'center'; ctx.font = 'bold 9px monospace';
    for (const [x, y, text] of game.level.signs || []) {
      const width = Math.ceil(ctx.measureText(text).width) + 10;
      ctx.fillStyle = '#a38163'; ctx.fillRect(x - 1, y - 39, 2, 39);
      ctx.fillStyle = '#473340'; ctx.fillRect(x - width / 2, y - 50, width, 13);
      ctx.fillStyle = '#eccaa0'; ctx.fillText(text, x, y - 40);
    }
  }

  // Repaints only the terrain that changed. Shading looks up to 8 px above each
  // pixel, so a change also recolours the band just below it.
  terrain(game) {
    if (game.revision === this.revision) return;
    const full = this.revision === -1;
    this.revision = game.revision;
    const dirty = game.takeDirty();
    if (!full && !dirty) return;
    const ctx = this.ground.getContext('2d');
    const x0 = full ? 0 : Math.max(0, dirty[0] - 1), y0 = full ? 0 : Math.max(0, dirty[1] - 1);
    const x1 = full ? game.width : Math.min(game.width, dirty[2] + 1), y1 = full ? game.height : Math.min(game.height, dirty[3] + 9);
    if (x1 <= x0 || y1 <= y0) return;
    const image = ctx.createImageData(x1 - x0, y1 - y0);
    const soil = this.art[game.level.chapter === 2 ? 'shale.webp' : 'earth.webp'];
    const colors = [...this.colors.slice(2), '#475546', '#41403e', '#617456', '#c9b5f1', '#9e88cc', '#929bad', '#596476', '#c0cad5'];
    const rgb = colors.map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const pos = y * game.width + x, material = game.terrain[pos];
      if (!material) continue;
      const i = ((y - y0) * (x1 - x0) + x - x0) * 4;
      const tile = material === 1 ? soil : material === 2 ? this.art['steel.webp'] : null;
      if (tile) {
        const depth = this.rockDepth[pos];
        const row = material === 2 ? y % tile.height : depth < tile.height ? depth : tile.height / 2 + depth % (tile.height / 2);
        const texel = (row * tile.width + x % tile.width) * 4;
        const light = !game.terrain[pos - game.width] ? 21 : !game.terrain[pos + game.width] || x + 1 === game.width || !game.terrain[pos + 1] ? -22 : 0;
        for (let k = 0; k < 3; k++) image.data[i + k] = tile.data[texel + k] + light;
        image.data[i + 3] = 255;
        continue;
      }
      const n = noise(Math.floor(x / 3), Math.floor(y / 3));
      let color;
      if (material === 2) color = rgb[x % 20 === 0 || y % 20 === 0 ? 9 : x % 20 === 1 || y % 20 === 1 ? 10 : 8];
      else if (material === 3) color = rgb[y % 2 ? 7 : 6];
      else if (!game.at(x, y - 1) || !game.at(x, y - 3)) color = rgb[2];
      else if (!game.at(x, y - 8)) color = rgb[n < 70 ? 1 : 2];
      else color = rgb[n < 12 ? 5 : n < 32 ? 3 : n < 44 ? 4 : 0];
      image.data[i] = color[0]; image.data[i + 1] = color[1]; image.data[i + 2] = color[2]; image.data[i + 3] = 255;
    }
    ctx.putImageData(image, x0, y0);
  }

  effect(event) {
    if (this.reducedMotion.matches) return;
    if (event.x === undefined) return;
    if (event.type === 'save' || (event.type === 'assign' && event.skill === 'stoner')) {
      this.cameos.push({ ...event, pose: event.type === 'save' ? 'cheer' : 'stoner', start: this.lastTick });
    }
    if (event.type === 'lost') this.cameos.push({ ...event, pose: 'cap', start: this.lastTick });
    if (event.type === 'boom') this.cameos.push({ ...event, pose: 'boot', start: this.lastTick });
    if (!['save', 'boom', 'lost', 'assign', 'portal', 'crystal'].includes(event.type)) return;
    const count = event.type === 'boom' ? 32 : 8;
    for (let i = 0; i < count; i++) this.particles.push({ x: event.x, y: event.y - 8,
      vx: (Math.random() - .5) * 4, vy: -Math.random() * 3 - 1, life: 30,
      color: event.type === 'portal' ? '#8adff0' : event.type === 'boom' ? '#f1bc7c' : event.type === 'lost' ? '#c78eaa' : '#cbefa0' });
  }

  draw(game, hovered, animate) {
    this.terrain(game);
    const elapsed = animate ? Math.max(0, game.tick - this.lastTick) : 0;
    this.lastTick = game.tick;
    const c = this.ctx;
    const landscape = this.art[game.level.chapter === 2 ? 'cliffs.webp' : 'hollow.webp'];
    c.fillStyle = this.colors[0]; c.fillRect(0, 0, game.width, game.height);
    if (landscape) {
      c.globalAlpha = .75;
      c.drawImage(landscape, 0, 0, game.width, game.height);
      c.globalAlpha = 1;
    }
    c.drawImage(this.background, 0, 0);
    c.drawImage(this.ground, 0, 0);
    const time = this.reducedMotion.matches ? 0 : game.tick;
    if (this.reducedMotion.matches) this.particles = [];
    for (const [x, y, width, height, direction] of game.level.wind || []) {
      c.fillStyle = '#a9d5ea18'; c.fillRect(x, y, width, height);
      c.save(); c.translate(direction > 0 ? x + 20 : x + width - 20, y + height);
      c.scale(Math.sign(direction), 1); c.rotate(Math.sin(time / 9) * .035);
      stamp(c, 'windsock', 0, 0, 32); c.restore();
      c.fillStyle = '#dbf7ff'; c.strokeStyle = '#354661'; c.lineWidth = 2;
      c.font = '16px monospace'; c.textAlign = 'left';
      for (let py = y + 20; py < y + height; py += 38) {
        for (let px = x + 12; px < x + width - 20; px += 55) {
          const arrow = direction > 0 ? '→' : '←';
          c.strokeText(arrow, px, py); c.fillText(arrow, px, py);
        }
      }
    }
    for (const [x, y, width, height] of game.level.water || []) {
      c.fillStyle = '#226785c9'; c.fillRect(x, y, width, height);
      c.fillStyle = '#8be2ed';
      for (let px = x; px < x + width; px += 12) c.fillRect(px, y + Math.sin((px + time * 2) / 15) * 2, 8, 2);
      c.font = '9px monospace'; c.textAlign = 'center'; c.fillText('WATER', x + width / 2, y + 20);
    }
    for (const [x, y, width, height, flow] of game.level.water || []) {
      if (!flow) continue;
      c.fillStyle = '#c8f3f8'; c.font = '11px monospace'; c.textAlign = 'center';
      const arrow = flow > 0 ? '»' : '«';
      for (let px = x + 20; px < x + width - 10; px += 40) {
        const drift = ((flow * time * 0.5) % 40 + 40) % 40;
        const ax = x + 10 + ((px - x - 10 + drift) % (width - 20));
        if (!game.at(ax, y + height / 2)) c.fillText(arrow, ax, y + Math.min(height - 4, 34));
      }
      c.font = '9px monospace'; c.fillText(`CURRENT ${flow > 0 ? '→' : '←'}`, x + width / 2, y + Math.min(height - 2, 46));
    }
    for (const [x, y, width, direction] of game.level.conveyors || []) {
      for (let px = x; px < x + width; px++) if (game.at(px, y)) {
        const tread = ((px - direction * time) % 16 + 16) % 16;
        c.fillStyle = tread < 5 ? '#e9ba70' : '#3b485d'; c.fillRect(px, y, 1, 7);
        c.fillStyle = '#f6d99b'; c.fillRect(px, y, 1, 1);
      }
      c.fillStyle = '#f6d99b'; c.font = '11px monospace'; c.textAlign = 'center';
      for (let px = x + 16; px < x + width - 8; px += 32) if (game.at(px, y)) {
        c.fillText(direction > 0 ? '→' : '←', px, y + 20);
      }
      c.font = '9px monospace'; c.fillText(`BELT ${direction > 0 ? '→' : '←'}`, x + width / 2, y + 33);
    }
    for (const e of game.level.elevators || []) {
      const y = game.elevatorY(e);
      c.save(); c.strokeStyle = '#8e86a8'; c.setLineDash([2, 4]);
      for (const rail of [e.x + 3, e.x + e.width - 3]) { c.beginPath(); c.moveTo(rail, e.top - 24); c.lineTo(rail, e.bottom + 4); c.stroke(); }
      c.restore();
      c.fillStyle = '#c9bfe0'; c.fillRect(e.x, y, e.width, 4);
      c.fillStyle = '#5e5577'; c.fillRect(e.x, y + 4, e.width, 3);
      c.fillStyle = '#e8c46a'; c.fillRect(e.x + e.width / 2 - 1, e.top - 24, 2, y - e.top + 24);
      c.font = '9px monospace'; c.textAlign = 'center'; c.fillStyle = '#c9bfe0';
      c.fillText('ELEVATOR', e.x + e.width / 2, e.top - 28);
    }
    for (const patrol of game.level.patrols || []) {
      const [x, y] = game.patrolPosition(patrol), [width, height] = patrol.size;
      c.save(); c.strokeStyle = '#d88e80'; c.lineWidth = 1; c.setLineDash([3, 5]);
      c.beginPath(); c.moveTo(patrol.from[0] + width / 2, patrol.from[1] + height / 2);
      c.lineTo(patrol.to[0] + width / 2, patrol.to[1] + height / 2); c.stroke();
      c.setLineDash([]); c.fillStyle = '#a83d4b55'; c.fillRect(x, y, width, height);
      c.strokeStyle = '#ffbf9c'; c.strokeRect(x, y, width, height);
      c.translate(x + width / 2, y + height / 2); c.rotate(time / 7);
      const diameter = Math.min(width, height);
      stamp(c, 'saw', 0, diameter / 2, diameter); c.restore();
    }
    for (const hazard of game.level.hazards || []) {
      const [x, y, width, height, period] = hazard, active = game.hazardActive(hazard);
      c.fillStyle = active ? '#8b384b' : '#363e50'; c.fillRect(x, y, width, height);
      c.fillStyle = active ? '#ffb06e' : '#8cacc0';
      for (let px = x; px < x + width; px += 8) c.fillRect(px, y + Math.sin((px + time) / 12) * 2, 6, 2);
      if (period) {
        const phase = game.tick % period, left = active ? hazard[5] - phase : period - phase;
        c.font = '9px monospace'; c.textAlign = 'center';
        c.fillText(`${active ? 'DANGER' : 'SAFE'} ${Math.ceil(left / 30)}s`, x + width / 2, y - 12);
        c.fillRect(x, y - 7, width * left / (active ? hazard[5] : period - hazard[5]), 3);
      }
    }
    this.entrance(game.level.spawn, game.released < game.level.total && !game.nuking);
    this.exit(game.level.exit, time, game.exitOpen);
    for (const [i, [x, y]] of (game.level.crystals || []).entries()) if (!game.crystals.has(i)) {
      if (stamp(c, 'crystal', x, y + 8 + Math.sin(time / 12) * 2, 19)) continue;
      c.save(); c.translate(x, y + Math.sin(time / 12) * 2); c.rotate(Math.PI / 4);
      c.fillStyle = '#8df3df'; c.fillRect(-5, -5, 10, 10);
      c.fillStyle = '#e4fff3'; c.fillRect(-3, -3, 3, 3); c.restore();
    }
    for (const [x, y] of game.level.springs || []) {
      stamp(c, 'spring', x, y, 16 + Math.sin(time / 8));
      c.fillStyle = '#f4cd7f'; c.font = '14px monospace'; c.textAlign = 'center'; c.fillText('↑', x, y - 19);
    }
    for (const [i, gate] of (game.level.gates || []).entries()) {
      const open = game.openGates.has(i), [x, y, width, height] = gate.rect, [sx, sy] = gate.switch;
      c.fillStyle = open ? '#6ca982' : '#cfab69'; c.fillRect(sx - 10, sy - 5, 20, 5);
      c.font = '9px monospace'; c.textAlign = 'center'; c.fillText(`SWITCH ${i + 1}`, sx, sy - 15);
      c.fillText(`GATE ${i + 1}${open ? ' ✓' : ''}`, x + width / 2, y - 9);
      c.strokeStyle = open ? '#6ca982' : '#cfab69'; c.lineWidth = 2; c.strokeRect(x, y, width, height);
      if (!open) for (let px = x; px < x + width; px += 6) c.fillRect(px, y, 3, height);
    }
    for (const [i, portal] of (game.level.portals || []).entries()) {
      for (const [side, [x, y]] of [portal.from, portal.to].entries()) {
        c.strokeStyle = side ? '#ffd39a' : '#94e6f7'; c.lineWidth = 3;
        c.beginPath(); c.ellipse(x, y - 18, 12, 22, 0, 0, Math.PI * 2); c.stroke();
        c.fillStyle = c.strokeStyle; c.font = '9px monospace'; c.textAlign = 'center';
        c.fillText(`${i + 1} ${side ? 'OUT' : 'IN'}`, x, y - 47);
      }
    }
    for (const working of [false, true]) {
      for (const w of game.lemmings) {
        if (!w.alive || (w.state === 'blocker' || Object.hasOwn(PACE, w.state)) !== working) continue;
        this.lemming(w, time, w.id === hovered);
      }
    }
    if (this.reducedMotion.matches) this.cameos.length = 0;
    this.cameos = this.cameos.filter(p => time - p.start < 20);
    for (const p of this.cameos) {
      const t = Math.max(0, (time - p.start) / 20);
      c.globalAlpha = Math.min(1, 3 * (1 - t));
      if (p.pose === 'cap' || p.pose === 'boot') {
        const sign = p.pose === 'boot' ? 1 : -1;
        c.save(); c.translate(p.x + sign * t * 20, p.y - 16 - 23 * Math.sin(t * Math.PI));
        c.rotate(sign * t * 4); stamp(c, p.pose, 0, 4, 12); c.restore();
      } else stamp(c, p.pose, p.x, p.y - (p.pose === 'cheer' ? 15 * Math.sin(t * Math.PI) : 0), 34);
    }
    c.globalAlpha = 1;
    for (const p of this.particles) {
      c.globalAlpha = p.life / 30; c.fillStyle = p.color; c.fillRect(Math.round(p.x), Math.round(p.y), 3, 3);
      p.x += p.vx * elapsed; p.y += p.vy * elapsed + .05 * elapsed ** 2;
      p.vy += .1 * elapsed; p.life -= elapsed;
    }
    this.particles = this.particles.filter(p => p.life > 0);
    c.globalAlpha = 1;
  }

  entrance([x, y], open) {
    const c = this.ctx;
    if (this.art['lift.png']) {
      c.drawImage(this.art['lift.png'], x - 28, y - 74, 56, 76);
      if (!open) { c.fillStyle = '#4c3429'; c.fillRect(x - 18, y - 12, 36, 3); }
      this.label('IN', x, Math.max(10, y - 77));
      return;
    }
    c.fillStyle = '#383145'; c.fillRect(x - 24, y - 50, 48, 36);
    c.fillStyle = '#ad92b7'; c.fillRect(x - 28, y - 53, 56, 5); c.fillRect(x - 28, y - 18, 56, 5);
    c.fillStyle = '#796483'; c.fillRect(x - 24, y - 48, 6, 30); c.fillRect(x + 18, y - 48, 6, 30);
    c.fillStyle = '#16172b'; c.fillRect(x - 16, y - 43, 32, 25);
    c.fillStyle = open ? '#c1e88e' : '#937da0';
    c.fillRect(x - 5, y - 38, 10, 3); c.fillRect(x - 2, y - 35, 4, 7); c.fillRect(x - 5, y - 30, 10, 2);
    if (open) { c.fillStyle = '#7c6a88'; c.fillRect(x - 20, y - 13, 5, 14); c.fillRect(x + 15, y - 13, 5, 14); }
    c.font = '9px monospace'; c.textAlign = 'center'; c.fillStyle = '#b2a1c5'; c.fillText('IN', x, y - 62);
  }

  exit([x, y], time, open) {
    const c = this.ctx;
    if (open && this.art['home.png']) {
      c.drawImage(this.art['home.png'], x - 44, y - 67, 88, 69);
      this.label('HOME', x, y - 70);
      return;
    }
    c.fillStyle = '#9c86ab'; c.fillRect(x - 25, y - 42, 50, 42);
    c.fillStyle = '#bca2ca'; c.fillRect(x - 29, y - 45, 58, 6); c.fillRect(x - 23, y - 51, 46, 6); c.fillRect(x - 17, y - 56, 34, 5);
    c.fillStyle = '#272333'; c.fillRect(x - 15, y - 33, 30, 33); c.fillRect(x - 10, y - 38, 20, 6);
    c.fillStyle = open ? '#b9e490' : '#7b6b8a'; c.fillRect(x - 11, y - 29, 22, 29);
    c.fillStyle = open ? '#d2f1b0' : '#aa8fb7'; c.fillRect(x - 7, y - 26, 14, 26);
    c.fillStyle = '#8b739d'; c.fillRect(x - 29, y - 4, 58, 4);
    for (const dx of [-36, 36]) {
      c.fillStyle = '#8a737b'; c.fillRect(x + dx, y - 26, 3, 22);
      c.fillStyle = '#edbf78'; c.fillRect(x + dx - 2, y - 32, 7, 8);
      c.fillStyle = '#ffe0a3'; c.fillRect(x + dx, y - 34 - (Math.floor(time / 6) % 2) * 2, 3, 8);
    }
    c.textAlign = 'center'; c.font = '9px monospace'; c.fillStyle = '#c4e99e'; c.fillText(open ? 'HOME' : 'NEED CRYSTALS', x, y - 66);
  }

  label(text, x, y) {
    const c = this.ctx;
    c.font = 'bold 9px monospace'; c.textAlign = 'center';
    const width = c.measureText(text).width + 8;
    c.fillStyle = '#15212cef'; c.fillRect(x - width / 2, y - 9, width, 12);
    c.fillStyle = '#ffebbc'; c.fillText(text, x, y);
  }

  lemming(w, time, selected) {
    const c = this.ctx, x = Math.round(w.x), y = Math.round(w.y);
    const last = this.acting.get(w) || { state: w.state, dir: w.dir, landed: -100, turned: -100 };
    if (w.state === 'walk' && ['fall', 'jump'].includes(last.state)) last.landed = time;
    if (w.dir !== last.dir) last.turned = time;
    last.state = w.state; last.dir = w.dir; this.acting.set(w, last);
    c.save(); c.translate(x, y); c.scale(w.dir, 1);
    if (w.runner && w.state === 'walk') {
      c.fillStyle = '#f7ce86';
      c.fillRect(-19, -12, 9, 2); c.fillRect(-15, -6, 6, 2);
    }
    if (selected) { c.strokeStyle = '#f3f6ba'; c.lineWidth = 1; c.strokeRect(-10, -35, 20, 38); }
    if (w.state === 'fall' && !w.floater && w.fall > SAFE_FALL * .75) {
      c.fillStyle = w.fall > SAFE_FALL ? '#ff8d91' : '#ffe2a2';
      c.font = 'bold 14px monospace'; c.textAlign = 'center'; c.fillText('!', 0, -41);
    }
    if (w.shield) {
      c.strokeStyle = w.shield < 45 ? '#ffbd79' : '#84ebf2'; c.lineWidth = 2;
      c.beginPath(); c.ellipse(0, -15, 15, 27, 0, 0, Math.PI * 2); c.stroke();
      c.fillStyle = c.strokeStyle; c.fillRect(-12, 7, 24 * w.shield / 180, 2);
    }
    const motion = !this.reducedMotion.matches;
    if (!actor(c, w, time, motion, motion ? last.landed + 6 - time : 0, motion && time - last.turned < 5)) {
      const base = this.art['gnome.png'];
      if (base) c.drawImage(base, -10, -40, 20, 40);
    }
    if (w.state === 'builder' || w.state === 'platformer') {
      c.fillStyle = '#41374f'; c.fillRect(-12, 5, 24, 3);
      c.fillStyle = w.steps >= 13 ? '#ffbd79' : '#c5f394';
      c.fillRect(-12, 5, 24 * (16 - w.steps) / 16, 3);
    }
    c.restore();
    if (w.state === 'swim' && w.breath < BREATH) {
      // Breath left under rock, draining clockwise; red in the last third.
      c.strokeStyle = w.breath < BREATH / 3 ? '#ff8d91' : '#bfeefc'; c.lineWidth = 2;
      c.beginPath(); c.arc(x, y - 24, 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * w.breath / BREATH); c.stroke();
    }
    if (w.bomb) { c.fillStyle = '#ffbfab'; c.textAlign = 'center'; c.font = 'bold 11px monospace'; c.fillText(Math.ceil(w.bomb / 30), x, y - 40); }
    else if (w.floater || w.climber) {
      c.fillStyle = '#e2d2ed'; c.fillRect(x - 10, y - 25, 2, 2);
    }
  }
}
