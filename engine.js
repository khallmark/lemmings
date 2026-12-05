export const WIDTH = 960;
export const HEIGHT = 440;
export const TICK_RATE = 30;
export const SAFE_FALL = 100;
// Ticks a Swimmer can stay under rock: 8 s.
export const BREATH = 240;
// Bump when a rule change would make old replays play out differently.
export const ENGINE_VERSION = 10;

// Ticks per action for each job. A walker moves 1 px every tick (30 px/s), so
// every job is slower than the crowd: anyone behind catches up with the gnome
// doing it, and walks off an unfinished stair or into an unfinished tunnel.
export const PACE = {
  digger: 7,      // 3 px down per action: about 13 px/s
  basher: 8,      // 2 px forward: 7.5 px/s, the slowest way through
  builder: 18,    // one 6 px step: 10 px/s, so 16 steps take 9.6 s
  miner: 10,      // 4 px forward and 2 down: 12 px/s
  platformer: 10, // one 6 px plank: 18 px/s
};
// Movement in px per tick, as [moving ticks, out of ticks]. Runners go twice as fast.
export const STRIDE = {
  climb: [1, 3],  // 10 px/s, Runner 20
  swim: [1, 2],   // 15 px/s, Runner 30
};

// Browser-independent, fixed-step simulation. Rendering never changes the world.
export class Game {
  #releaseInterval = 45;
  #spawnIn = 15;

  constructor(level) {
    this.level = level;
    this.openGates = new Set();
    this.crystals = new Set();
    this.width = level.width || WIDTH;
    this.height = level.height || HEIGHT;
    this.terrain = new Uint8Array(this.width * this.height);
    this.revision = 0;
    // Union of terrain changed since the renderer last took it; null means nothing.
    this.dirty = null;
    for (const [x, y, w, h, material = 1] of level.terrain) this.paint(x, y, w, h, material);
    this.lemmings = [];
    this.skills = { ...level.skills };
    this.released = 0;
    this.saved = 0;
    this.dead = 0;
    this.tick = 0;
    this.status = 'ready';
    this.nuking = false;
    this.events = [];
    // Every accepted player input as [tick, type, ...args], applied before that tick's update.
    this.inputs = [];
  }

  at(x, y) {
    x = Math.floor(x); y = Math.floor(y);
    for (const e of this.level.elevators || []) {
      const top = this.elevatorY(e);
      if (x >= e.x && x < e.x + e.width && y >= top && y < top + 4) return 2;
    }
    if ((this.level.gates || []).some((g, i) => !this.openGates.has(i) &&
      x >= g.rect[0] && x < g.rect[0] + g.rect[2] && y >= g.rect[1] && y < g.rect[1] + g.rect[3])) return 2;
    return x < 0 || x >= this.width || y < 0 || y >= this.height ? 0 : this.terrain[y * this.width + x];
  }

  markDirty(x, y, width, height) {
    const d = this.dirty, x1 = x + width, y1 = y + height;
    this.dirty = d ? [Math.min(d[0], x), Math.min(d[1], y), Math.max(d[2], x1), Math.max(d[3], y1)] : [x, y, x1, y1];
  }

  takeDirty() {
    const dirty = this.dirty;
    this.dirty = null;
    return dirty;
  }

  paint(x, y, width, height, material) {
    let changed = 0;
    for (let py = Math.max(0, Math.floor(y)); py < Math.min(this.height, Math.ceil(y + height)); py++) {
      for (let px = Math.max(0, Math.floor(x)); px < Math.min(this.width, Math.ceil(x + width)); px++) {
        const i = py * this.width + px;
        if (this.terrain[i] === 2 || this.terrain[i] === material) continue;
        this.terrain[i] = material;
        changed++;
      }
    }
    if (changed) { this.revision++; this.markDirty(Math.floor(x), Math.floor(y), Math.ceil(width) + 1, Math.ceil(height) + 1); }
    return changed;
  }

  start() { if (this.status === 'ready') this.status = 'running'; }

  setReleaseRate(rate) {
    if (!Number.isInteger(rate) || rate < 1 || rate > 10) return;
    this.#releaseInterval = 85 - rate * 8;
    this.#spawnIn = Math.min(this.#spawnIn, this.#releaseInterval);
    this.inputs.push([this.tick, 'rate', rate]);
  }

  assign(id, skill) {
    const w = this.lemmings.find(w => w.id === id && w.alive);
    if (this.status !== 'running' || !w || !(this.skills[skill] > 0)) return false;
    if (skill === 'walker') {
      if (w.state === 'walk' || !this.at(w.x, w.y)) return false;
      w.state = 'walk';
    } else if (skill === 'turner') {
      if (w.state !== 'walk' && w.state !== 'swim') return false;
      w.dir *= -1;
    } else if (skill === 'jumper') {
      // A Swimmer in open water breaches: it leaps from the surface like a Jumper from the ground.
      const water = w.state === 'swim' && (this.level.water || []).find(([x, y, width, height]) =>
        w.x >= x && w.x < x + width && w.y >= y && w.y < y + height);
      // A gnome a spring has just thrown flies twice as high: a super bounce.
      const sprung = w.state === 'jump' && w.sprung > 0;
      if (water) {
        for (let y = w.y - 1; y >= water[1] - 20; y--) if (this.at(w.x, y)) return false;
        w.y = water[1] - 1;
      } else if (!sprung && (w.state !== 'walk' || !this.at(w.x, w.y))) return false;
      w.state = 'jump'; w.vy = sprung ? -7 : -5; w.fall = 0; w.sprung = 0;
    } else if (skill === 'stoner') {
      this.paint(w.x - 8, w.y - 12, 17, 13, 1);
      this.finish(w);
    } else if (skill === 'shield') {
      if (w.shield) return false;
      w.shield = 180;
    } else if (['climber', 'floater', 'runner', 'swimmer'].includes(skill)) {
      if (w[skill]) return false;
      w[skill] = true;
    } else if (skill === 'bomber') {
      if (w.bomb) return false;
      w.bomb = 90;
    } else {
      if (!['blocker', 'builder', 'platformer', 'basher', 'miner', 'digger'].includes(skill) ||
          !this.at(w.x, w.y) || w.state === 'climb' || w.state === skill ||
          // A Stopper only takes a Burrower: it digs itself out, and the crowd it held follows.
          (w.state === 'blocker' && skill !== 'digger')) return false;
      w.state = skill;
      w.actionTick = 0;
      w.steps = 0;
    }
    this.skills[skill]--;
    this.inputs.push([this.tick, 'assign', id, skill]);
    this.events.push({ type: 'assign', id, skill, x: w.x, y: w.y });
    return true;
  }

  nuke() {
    if (this.status !== 'running' || this.nuking) return;
    this.nuking = true;
    this.inputs.push([this.tick, 'nuke']);
    this.lemmings.filter(w => w.alive).forEach((w, i) => { w.bomb = Math.min(w.bomb || Infinity, 30 + i * 5); });
  }

  finish(w, rescued = false) {
    w.alive = false;
    if (rescued) this.saved++; else this.dead++;
    this.events.push({ type: rescued ? 'save' : 'lost', x: w.x, y: w.y });
  }

  explode(w) {
    for (let dy = -26; dy <= 26; dy++) {
      const half = Math.floor(Math.sqrt(26 ** 2 - dy ** 2));
      this.paint(w.x - half, w.y - 8 + dy, half * 2 + 1, 1, 0);
    }
    this.events.push({ type: 'boom', x: w.x, y: w.y - 8 });
    this.finish(w);
  }

  update() {
    if (this.status !== 'running') return;
    this.tick++;
    const remaining = this.level.time - this.tick / TICK_RATE;
    if (remaining > 0 && remaining <= 30 && Number.isInteger(remaining) && (remaining % 5 === 0 || remaining <= 5)) {
      this.events.push({ type: 'warning', remaining });
    }
    if (!this.nuking && this.released < this.level.total && --this.#spawnIn <= 0) {
      this.lemmings.push({ id: this.released++, x: this.level.spawn[0], y: this.level.spawn[1],
        dir: this.level.direction || 1, state: 'fall', alive: true, fall: 0, vy: 0,
        climber: false, floater: false, bomb: 0, actionTick: 0, steps: 0 });
      this.events.push({ type: 'spawn', x: this.level.spawn[0], y: this.level.spawn[1] });
      this.#spawnIn = this.#releaseInterval;
    }
    // Anyone standing on an elevator moves with it, including Stoppers and gnomes at work.
    for (const e of this.level.elevators || []) {
      const was = this.elevatorY(e, this.tick - 1), now = this.elevatorY(e);
      if (was !== now) for (const w of this.lemmings) {
        if (w.alive && w.y === was && w.x >= e.x && w.x < e.x + e.width && !['fall', 'jump', 'climb'].includes(w.state)) {
          w.y = now;
        }
      }
    }
    // Riders keep walking, so anyone who reaches the platform's edge steps off and falls.
    for (const w of this.lemmings) if (w.alive) this.move(w);
    // Stoppers alone cannot get home without a Walker, so they do not hold the level open.
    const alive = this.lemmings.some(w => w.alive && (w.state !== 'blocker' || w.bomb || this.skills.walker > 0));
    if ((!alive && (this.released === this.level.total || this.nuking)) || this.tick >= this.level.time * TICK_RATE) {
      for (const w of this.lemmings) if (w.alive) this.finish(w);
      this.status = this.saved >= this.level.need ? 'won' : 'lost';
      this.events.push({ type: this.status });
    }
  }

  hazardActive(hazard) {
    return !hazard[4] || this.tick % hazard[4] < hazard[5];
  }

  patrolPosition(patrol) {
    const phase = this.tick % patrol.period / patrol.period;
    const travel = phase < .5 ? phase * 2 : (1 - phase) * 2;
    return patrol.from.map((start, i) => start + (patrol.to[i] - start) * travel);
  }

  // An elevator waits at the bottom, rises 1 px per tick, waits at the top, and comes back down.
  elevatorY(elevator, tick = this.tick) {
    const { top, bottom, dwell = 60, phase = 0 } = elevator, travel = bottom - top;
    let t = (tick + phase) % (2 * (dwell + travel));
    if (t < dwell) return bottom;
    if ((t -= dwell) < travel) return bottom - t;
    if ((t -= travel) < dwell) return top;
    return top + t - dwell;
  }

  get exitOpen() { return this.crystals.size >= (this.level.requiredCrystals || 0); }

  move(w) {
    if (w.bomb && --w.bomb === 0) { this.explode(w); return; }
    if (w.shield) w.shield--;
    if (w.x < 3 || w.x >= this.width - 3 || w.y >= this.height ||
        (!w.shield && (this.level.hazards || []).some(h => this.hazardActive(h) && w.x >= h[0] && w.x < h[0] + h[2] && w.y >= h[1] && w.y < h[1] + h[3]))) {
      this.finish(w); return;
    }
    if (!w.shield && (this.level.patrols || []).some(patrol => {
      const [x, y] = this.patrolPosition(patrol);
      return w.x >= x && w.x < x + patrol.size[0] && w.y >= y && w.y < y + patrol.size[1];
    })) { this.finish(w); return; }
    (this.level.crystals || []).forEach(([x, y], i) => {
      if (!this.crystals.has(i) && Math.hypot(w.x - x, w.y - 10 - y) < 16) {
        this.crystals.add(i); this.events.push({ type: 'crystal', x, y });
      }
    });
    const [ex, ey] = this.level.exit;
    if (Math.abs(w.x - ex) < 15 && Math.abs(w.y - ey) < 12) {
      if (this.exitOpen) { this.finish(w, true); return; }
      w.dir = w.x < ex ? -1 : 1;
    }

    (this.level.gates || []).forEach((gate, i) => {
      if (!this.openGates.has(i) && Math.abs(w.x - gate.switch[0]) < 10 && Math.abs(w.y - gate.switch[1]) < 12) {
        this.openGates.add(i); this.revision++; this.markDirty(...gate.rect);
        this.events.push({ type: 'switch', x: gate.switch[0], y: gate.switch[1] });
      }
    });

    if (w.portalCooldown) w.portalCooldown--;
    else {
      const portal = (this.level.portals || []).find(p => Math.abs(w.x - p.from[0]) < 10 && Math.abs(w.y - p.from[1]) < 12);
      if (portal) {
        [w.x, w.y] = portal.to; w.fall = 0; w.vy = 0; w.state = 'fall'; w.portalCooldown = 30;
        this.events.push({ type: 'portal', x: w.x, y: w.y }); return;
      }
    }

    const water = (this.level.water || []).find(([x, y, width, height]) =>
      w.x >= x && w.x < x + width && w.y >= y && w.y < y + height);
    if (water) { this.swim(w, water); return; }
    if (w.state === 'swim') w.state = 'walk';

    if (w.state === 'walk' && this.at(w.x, w.y) && (this.level.springs || []).some(([x, y]) => Math.abs(w.x - x) < 5 && Math.abs(w.y - y) < 5)) {
      w.state = 'jump'; w.vy = -5; w.fall = 0; w.sprung = 10;
      this.events.push({ type: 'spring', x: w.x, y: w.y });
    }

    if (w.state === 'jump') {
      if (w.sprung) w.sprung--;
      w.vy += 0.25;
      if (!this.at(w.x + w.dir * 3, w.y - 8)) w.x += w.dir * 2;
      // A Scaler in midair grabs the wall it meets and climbs it.
      else if (w.climber) { w.state = 'climb'; w.vy = 0; return; }
      else w.dir *= -1;
      for (let i = 0; i < Math.ceil(Math.abs(w.vy)); i++) {
        if (w.vy < 0 && (this.at(w.x, w.y - 20) || w.y < 20)) { w.vy = 0; break; }
        if (w.vy >= 0 && this.at(w.x, w.y)) { w.state = 'walk'; w.vy = 0; return; }
        w.y += w.vy < 0 ? -1 : 1;
      }
      if (w.vy >= 5) { w.state = 'fall'; w.fall = 55; }
      return;
    }

    if (w.state === 'climb') {
      for (let i = this.stride(w, 'climb'); i > 0 && w.state === 'climb'; i--) {
        if (this.at(w.x, w.y - 18) || w.y < 20) { w.dir *= -1; w.state = 'fall'; w.fall = 0; return; }
        if (!this.at(w.x + w.dir * 4, w.y - 1)) {
          w.x += w.dir * 5; w.state = 'walk'; w.fall = 0;
        } else w.y--;
      }
      return;
    }

    if (!this.at(w.x, w.y)) {
      w.state = 'fall';
      const wind = (this.level.wind || []).find(([x, y, width, height]) => w.x >= x && w.x < x + width && w.y >= y && w.y < y + height);
      if (wind && w.floater && !this.at(w.x + wind[4], w.y - 8) && !this.at(w.x + wind[4], w.y)) w.x += wind[4];
      w.vy = Math.min(w.vy + 0.35, w.floater && w.fall > 20 ? 1.2 : 5);
      const distance = Math.max(1, Math.floor(w.vy));
      for (let i = 0; i < distance; i++) {
        if (this.at(w.x, w.y)) break;
        w.y++; w.fall++;
      }
      if (this.at(w.x, w.y)) {
        if (w.fall > SAFE_FALL && !w.floater) { this.finish(w); return; }
        w.state = 'walk'; w.fall = 0; w.vy = 0;
      }
      return;
    }
    w.fall = 0; w.vy = 0;
    if (w.state === 'fall') w.state = 'walk';
    if (w.state === 'blocker') return;

    if (w.state === 'builder' || w.state === 'platformer') {
      if (++w.actionTick % PACE[w.state]) return;
      const rise = w.state === 'builder' ? 2 : 0;
      const front = w.x + w.dir * 7;
      if (this.at(front, w.y - 5) || this.at(w.x + w.dir * 4, w.y - 18)) {
        // Close the slot between the last step and the wall so nobody falls into it.
        this.closeGap(w);
        w.state = 'walk'; w.dir *= -1; return;
      }
      this.paint(w.dir > 0 ? w.x - 2 : w.x - 7, w.y - rise, 10, 2, 3);
      w.x += w.dir * 6; w.y -= rise;
      if (++w.steps >= 16) { this.closeGap(w); w.state = 'walk'; }
      return;
    }

    if (w.state === 'basher' || w.state === 'miner' || w.state === 'digger') {
      if (++w.actionTick % PACE[w.state]) return;
      const digging = w.state === 'digger', mining = w.state === 'miner';
      const x = digging ? w.x - 7 : w.dir > 0 ? w.x : w.x - 12;
      const y = digging ? w.y : w.y - 18;
      const width = digging ? 15 : 13, height = digging ? 3 : mining ? 20 : 18;
      let steel = false;
      for (let py = y; py < y + height; py++) for (let px = x; px < x + width; px++) steel ||= this.at(px, py) === 2;
      if (steel) { w.state = 'walk'; if (!digging) w.dir *= -1; return; }
      const removed = this.paint(x, y, width, height, 0);
      if (digging) w.y += 3;
      else { w.x += w.dir * (mining ? 4 : 2); if (mining) w.y += 2; }
      if (!removed) w.state = 'walk';
      return;
    }

    const belt = (this.level.conveyors || []).find(([x, y, width]) =>
      w.x >= x && w.x < x + width && w.y === y);
    const speed = (w.runner ? 2 : 1) + (belt ? belt[3] * w.dir : 0);
    for (let step = 0; step < speed && w.state === 'walk' && this.at(w.x, w.y); step++) this.walk(w);
  }

  // Bridge the few pixels between a finished stair or bridge and a ledge just ahead,
  // so nobody drops through a crack the player could not see.
  closeGap(w) {
    let start = 1;
    while (start < 4 && this.at(w.x + w.dir * start, w.y)) start++;
    let end = start;
    while (end < start + 8 && !this.at(w.x + w.dir * end, w.y)) end++;
    if (end > start && end < start + 8) this.paint(w.dir > 0 ? w.x + start : w.x - end + 1, w.y, end - start, 2, 3);
  }

  // A Swimmer sinks to swim depth, slips past underwater rock, holds its breath under it,
  // and climbs out onto a low bank. Anyone else drowns.
  swim(w, water) {
    if (!w.swimmer) { this.finish(w); return; }
    if (w.state !== 'swim') { w.state = 'swim'; w.breath = BREATH; }
    w.fall = 0; w.vy = 0;
    const wet = (x, y) => !this.at(x, y) && (this.level.water || []).some(([wx, wy, ww, wh]) =>
      x >= wx && x < wx + ww && y >= wy && y < wy + wh);
    const surface = water[1];
    let bed = w.y;
    while (bed < w.y + 60 && !this.at(w.x, bed + 1)) bed++;
    const depth = Math.min(surface + 14, bed - 1);
    // Sink toward swim depth, and rise back to it only where the way ahead is open at that height.
    const ahead = w.x + w.dir * 3;
    if (depth > w.y && wet(w.x, w.y + 1)) w.y++;
    else if (depth < w.y && wet(w.x, w.y - 5) && wet(ahead, w.y - 1) && wet(ahead, w.y - 5)) w.y--;
    // Breath drains only while rock closes the water above.
    let covered = false;
    for (let y = w.y - 1; y >= surface - 1 && !covered; y--) covered = !!this.at(w.x, y);
    w.breath = covered ? w.breath - 1 : BREATH;
    if (w.breath <= 0) { this.finish(w); return; }
    for (let i = this.stride(w, 'swim'); i > 0 && w.state === 'swim'; i--) {
      const nx = w.x + w.dir * 3;
      if (wet(nx, w.y) && wet(nx, w.y - 4)) { w.x += w.dir; continue; }
      // Look for open water a little above or below, nearest first.
      const dy = [...Array(12)].flatMap((_, k) => [-(k + 1), k + 1]).find(d => wet(nx, w.y + d) && wet(nx, w.y + d - 4));
      if (dy !== undefined) { w.y += Math.sign(dy); continue; }
      // A bank whose lip is at most 8 px above the surface can be climbed out onto.
      let lip = surface - 8;
      while (lip <= w.y && !this.at(nx, lip)) lip++;
      if (lip <= w.y && !this.at(nx, lip - 1) && lip >= surface - 8) {
        w.x = nx; w.y = lip; w.state = 'walk'; w.breath = 0; return;
      }
      if (w.climber && this.at(nx, w.y)) { w.y = surface - 1; w.state = 'climb'; return; }
      w.dir *= -1;
    }
    // A current carries swimmers at their own stroke, so they stall against it and race along with it.
    const flow = water[4];
    if (flow && w.state === 'swim' && this.tick % STRIDE.swim[1] === 0) {
      const nx = w.x + flow * 3;
      if (wet(nx, w.y) && wet(nx, w.y - 4)) w.x += flow;
    }
  }

  // How many px a climbing or swimming gnome moves this tick.
  stride(w, kind) {
    const [moving, of] = STRIDE[kind];
    const tick = w.strideTick = (w.strideTick || 0) + 1;
    return (tick % of < moving ? 1 : 0) * (w.runner ? 2 : 1);
  }

  walk(w) {
    if (this.lemmings.some(b => b !== w && b.alive && b.state === 'blocker' &&
      Math.abs(b.y - w.y) < 16 && (b.x - w.x) * w.dir > 0 && Math.abs(b.x - w.x) < 11 && (b.dir = -w.dir))) {
      // A Stopper faces the crowd it turns, so once freed it follows them.
      w.dir *= -1;
    }
    const nx = w.x + w.dir;
    let step = 0;
    while (step <= 3 && this.at(nx + w.dir * 3, w.y - 1 - step)) step++;
    // Built steps and planks never act as walls: a gnome under a stair walks on or climbs
    // onto it at its foot, so nobody is trapped beneath one.
    const head = y => { const m = this.at(nx + w.dir * 3, y); return m && m !== 3; };
    const wall = (step > 3 && head(w.y - 4)) || head(w.y - 9) || head(w.y - 16);
    if (wall) {
      if (w.climber) w.state = 'climb'; else w.dir *= -1;
    } else {
      w.x = nx; w.y -= step;
      for (let down = 0; down < 3 && !this.at(w.x, w.y); down++) { w.y++; w.fall++; }
    }
  }
}
