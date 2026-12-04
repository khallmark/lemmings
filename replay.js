import { ENGINE_VERSION, TICK_RATE } from './engine.js';

// A replay is the list of inputs a Game recorded ([tick, type, ...args]).
// The simulation is deterministic, so applying the same inputs at the same
// ticks reproduces the run exactly. Demo routes use the same format.
export class Playback {
  constructor(inputs) {
    this.inputs = inputs;
    this.next = 0;
  }

  // Call before each game.update(), like a player acting between ticks.
  drive(game) {
    while (this.next < this.inputs.length && this.inputs[this.next][0] <= game.tick) {
      const [tick, type, a, b] = this.inputs[this.next++];
      if (tick !== game.tick) continue;
      if (type === 'assign') game.assign(a, b);
      else if (type === 'rate') game.setReleaseRate(a);
      else if (type === 'nuke') game.nuke();
    }
  }
}

export const skillsUsed = game => Object.entries(game.level.skills)
  .reduce((sum, [id, count]) => sum + count - game.skills[id], 0);

// Saving one more gnome always outranks every style point.
export function score(game) {
  const unused = Object.values(game.skills).reduce((a, b) => a + b, 0);
  const secondsLeft = Math.max(0, Math.floor(game.level.time - game.tick / TICK_RATE));
  const spareCrystals = Math.max(0, game.crystals.size - (game.level.requiredCrystals || 0));
  return game.saved * 1000 + unused * 100 + secondsLeft * 10 + spareCrystals * 250;
}

const TEXT_FIELDS = new Set(['name', 'theme', 'hint', 'difficulty', 'chapter', 'introduces', 'rests']);

// Changes to wording never invalidate replays; changes to the playfield do.
export function layoutHash(level) {
  const json = JSON.stringify(level, (key, value) => TEXT_FIELDS.has(key) ? undefined : value);
  let hash = 0x811c9dc5;
  for (let i = 0; i < json.length; i++) hash = Math.imul(hash ^ json.charCodeAt(i), 0x01000193);
  return (hash >>> 0).toString(36);
}

export const playable = (level, entry) => entry.hash === layoutHash(level) && entry.version === ENGINE_VERSION;

const KEEP = 5;
const validEntry = entry => entry && typeof entry === 'object' && Number.isInteger(entry.score) &&
  Number.isInteger(entry.saved) && Number.isInteger(entry.ticks) && Array.isArray(entry.inputs);

// Per-level top-5 scores (wins only) and the last 5 attempts, each with its replay.
export class Records {
  constructor(storage, key = 'gnomes-v2-records') {
    this.storage = storage;
    this.key = key;
    this.data = {};
    try {
      const stored = JSON.parse(storage?.getItem(key) || '{}');
      for (const [id, value] of Object.entries(stored || {})) {
        this.data[id] = {
          scores: (value?.scores || []).filter(validEntry).slice(0, KEEP),
          recent: (value?.recent || []).filter(validEntry).slice(0, KEEP),
        };
      }
    } catch { /* Corrupt or unavailable storage starts fresh. */ }
  }

  level(id) { return this.data[id] || { scores: [], recent: [] }; }

  best(id) { return this.level(id).scores[0]; }

  // Records a finished attempt. Returns its high-score rank (1–5) or 0.
  add(game, date = Date.now()) {
    const { level } = game;
    const entry = { score: game.status === 'won' ? score(game) : 0, won: game.status === 'won',
      saved: game.saved, ticks: game.tick, used: skillsUsed(game), gems: game.crystals.size,
      date, hash: layoutHash(level), version: ENGINE_VERSION, inputs: game.inputs };
    const record = this.data[level.id] = this.level(level.id);
    record.recent = [entry, ...record.recent].slice(0, KEEP);
    let rank = 0;
    if (entry.won) {
      record.scores = [...record.scores, entry].sort((a, b) => b.score - a.score || a.date - b.date).slice(0, KEEP);
      rank = record.scores.indexOf(entry) + 1;
    }
    this.save();
    return { entry, rank };
  }

  save() {
    // When storage is full, drop the oldest unpinned attempts first.
    for (;;) {
      try { this.storage?.setItem(this.key, JSON.stringify(this.data)); return true; } catch {
        let oldest = null;
        for (const record of Object.values(this.data)) {
          const last = record.recent.at(-1);
          if (last && (!oldest || last.date < oldest.entry.date)) oldest = { record, entry: last };
        }
        if (!oldest) return false;
        oldest.record.recent.pop();
      }
    }
  }
}
