import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from './engine.js';
import { LEVELS, UNDERBOUGH } from './levels.js';

function run(game, act = () => {}) {
  game.start();
  for (let tick = 0; tick < game.level.time * 30 + 1 && game.status === 'running'; tick++) {
    act(game);
    game.update();
  }
  return game;
}

// Play every authored level through its public simulation API. These are legal
// player inputs, never teleports, terrain edits, or changes to the rescue count.
const solutions = [
  g => { const w = g.lemmings[0]; if (w?.state === 'walk' && w.x >= 410 && w.x < 420 && g.skills.basher === 5) g.assign(w.id, 'basher'); },
  g => { const w = g.lemmings[0]; if (w?.state === 'walk' && w.x === 404 && g.skills.builder === 6) g.assign(w.id, 'builder'); },
  g => { for (const w of g.lemmings) if (w.alive && !w.floater) g.assign(w.id, 'floater'); },
  g => { for (const w of g.lemmings) if (w.alive && !w.climber) g.assign(w.id, 'climber'); },
  g => { const w = g.lemmings[0]; if (w?.state === 'walk' && w.x === 160 && g.skills.digger === 5) g.assign(w.id, 'digger'); },
  g => { const w = g.lemmings[0]; if (w?.state === 'walk' && w.x === 160 && g.skills.miner === 6) g.assign(w.id, 'miner'); },
  g => {
    const w = g.lemmings[0];
    if (w?.state === 'walk' && w.x === 495 && g.skills.blocker === 3) g.assign(w.id, 'blocker');
    if (g.saved === 9) g.nuke();
  },
  g => {
    for (const w of g.lemmings) {
      if (!w.alive) continue;
      if (w.x > 500 && !w.climber) g.assign(w.id, 'climber');
      if (w.id === 0 && w.state === 'walk' && w.x === 250 && g.skills.basher === 5) g.assign(w.id, 'basher');
      if (w.state === 'walk' && w.dir === 1 && w.x === 414 && g.skills.builder === 8) g.assign(w.id, 'builder');
    }
  },
  g => { const w = g.lemmings[0]; if (w?.state === 'walk' && w.x === 346 && g.skills.platformer === 8) g.assign(w.id, 'platformer'); },
  g => { for (const w of g.lemmings) if (w.alive && !w.swimmer) g.assign(w.id, 'swimmer'); },
  g => { for (const w of g.lemmings) if (w.alive && w.state === 'walk' && w.x === 345) g.assign(w.id, 'jumper'); },
  g => { for (const w of g.lemmings) if (w.alive && w.x === 330 && !w.shield) g.assign(w.id, 'shield'); },
  g => { const w = g.lemmings[0]; if (w?.state === 'walk' && w.x === 290 && g.skills.basher === 3) g.assign(w.id, 'basher'); },
  g => { const w = g.lemmings[0]; if (w?.state === 'walk' && w.x === 240 && g.skills.basher === 3) g.assign(w.id, 'basher'); },
  g => { for (const w of g.lemmings) if (w.alive && !w.floater) g.assign(w.id, 'floater'); },
  g => { for (const w of g.lemmings) if (w.alive) { if (!w.runner) g.assign(w.id, 'runner'); if (w.x >= 325 && w.x <= 330 && !w.shield) g.assign(w.id, 'shield'); } },
  g => { for (const w of g.lemmings) if (w.alive && w.x === 330 && w.dir === -1) g.assign(w.id, 'turner'); },
  g => {
    const w = g.lemmings[0];
    if (w?.state === 'walk' && w.x === 495 && g.skills.blocker) g.assign(0, 'blocker');
    if (w?.state === 'blocker' && g.lemmings[9]?.dir === 1) { g.assign(0, 'walker'); g.assign(0, 'turner'); }
  },
  g => { const w = g.lemmings[0]; if (w?.state === 'walk' && [346, 586].includes(w.x)) g.assign(0, 'platformer'); },
  g => { const w = g.lemmings[0]; if (w?.state === 'walk' && w.x === 160 && g.skills.digger === 2) g.assign(0, 'digger'); },
  g => { for (const w of g.lemmings) if (w.alive) { if (!w.swimmer) g.assign(w.id, 'swimmer'); if (w.id === 0 && w.x === 160 && w.state === 'walk' && g.skills.miner === 3) g.assign(0, 'miner'); } },
  g => { for (const w of g.lemmings) if (w.alive && !w.climber) g.assign(w.id, 'climber'); },
  g => { for (const w of g.lemmings) if (w.alive) { if (!w.floater) g.assign(w.id, 'floater'); if (w.id === 0 && w.x === 260 && w.state === 'walk' && g.skills.digger === 2) g.assign(0, 'digger'); } },
  g => { for (const w of g.lemmings) if (w.alive) {
    if (!w.swimmer) g.assign(w.id, 'swimmer');
    if (w.id === 0 && w.state === 'walk' && w.x === 210 && g.skills.basher === 3) g.assign(0, 'basher');
    if (w.id === 0 && w.state === 'walk' && w.x === 314 && g.skills.builder === 3) g.assign(0, 'builder');
    if (w.x === 680 && !w.shield) g.assign(w.id, 'shield');
  } },
  g => { const w = g.lemmings.find(w => w.alive && w.state === 'walk' && w.x === 510); if (w && g.skills.basher === 2) g.assign(w.id, 'basher'); },
  g => { for (const w of g.lemmings) if (w.alive) { if (!w.floater) g.assign(w.id, 'floater'); if (!w.swimmer) g.assign(w.id, 'swimmer'); } },
  g => { for (const w of g.lemmings) if (w.alive) { if (!w.runner) g.assign(w.id, 'runner'); if (w.x >= 520 && w.x <= 524 && !w.shield) g.assign(w.id, 'shield'); } },
  g => { for (const w of g.lemmings) if (w.alive && w.state === 'fall' && w.x >= 360 && w.x < 375 && w.y >= 312) g.assign(w.id, 'stoner'); },
  g => { for (const w of g.lemmings) if (w.alive && !w.runner) g.assign(w.id, 'runner'); },
  g => {
    const w = g.lemmings[0];
    g.releaseHeld = g.released === 1 && w.x < 650;
    if (w?.state === 'walk' && w.x === 346 && g.skills.platformer === 2) g.assign(0, 'platformer');
    if (w?.state === 'walk' && w.x === 590 && g.skills.basher === 2) g.assign(0, 'basher');
  },
  g => { for (const w of g.lemmings) if (w.alive && !w.runner) g.assign(w.id, 'runner'); },
  g => {
    g.releaseHeld = g.released === 1 && g.lemmings[0].x < 480;
    for (const w of g.lemmings) if (w.alive) {
      if (!w.runner) g.assign(w.id, 'runner');
      if (w.state === 'walk' && w.x === 430 && g.skills.basher === 2) g.assign(w.id, 'basher');
      if (w.x >= 710 && w.x <= 720 && !w.shield) g.assign(w.id, 'shield');
    }
  },
  g => { for (const w of g.lemmings) if (w.alive && w.x === 300 && !w.shield) g.assign(w.id, 'shield'); },
  g => {
    const w = g.lemmings[0];
    g.releaseHeld = g.released === 1 && w.x < 510;
    if (w?.state === 'walk' && w.x === 300 && g.skills.builder === 2) g.assign(0, 'builder');
    if (w?.state === 'walk' && w.x === 396 && w.y === 268 && g.skills.platformer === 2) g.assign(0, 'platformer');
  },
  g => { for (const w of g.lemmings) if (w.alive) { if (!w.swimmer) g.assign(w.id, 'swimmer'); if (w.x === 560 && !w.shield) g.assign(w.id, 'shield'); } },
  g => {
    const first = g.lemmings[0];
    g.releaseHeld = g.released === 1 && first.x < 500;
    if (first?.state === 'walk' && first.x === 386 && g.skills.platformer === 2) g.assign(0, 'platformer');
    for (const w of g.lemmings) if (w.alive) {
      if (w.x >= 500 && !w.runner) g.assign(w.id, 'runner');
      if (w.x >= 550 && w.x <= 554 && !w.shield) g.assign(w.id, 'shield');
    }
  },
];

for (const [index, level] of LEVELS.entries()) {
  test(`level ${index + 1}: ${level.name} is solvable within its skill budget`, () => {
    const game = run(new Game(level), solutions[index]);
    assert.equal(game.status, 'won', `${game.saved}/${level.need} rescued, ${game.dead} lost`);
    assert.ok(game.saved >= level.need);
    assert.equal(game.released, game.saved + game.dead);
    for (const count of Object.values(game.skills)) assert.ok(count >= 0);
    const end = [game.tick, game.saved, game.dead];
    game.update();
    assert.deepEqual([game.tick, game.saved, game.dead], end, 'finished games must not advance');
  });
}

test('doing nothing fails the first puzzle; a wall is not a passable decoration', () => {
  const game = run(new Game(LEVELS[0]));
  assert.equal(game.status, 'lost');
  assert.equal(game.saved, 0);
});

test('encore puzzles require player intervention, not just waiting', () => {
  for (const level of LEVELS.slice(24)) assert.equal(run(new Game(level)).status, 'lost', level.name);
});

// Recorded controls: [simulation tick, worker id, assignment]. Entrance holds
// stay on the same clock in omission runs, even when the route goes wrong.
const relays = [
  { holds: [], moves: [[29, 0, 'climber'], [359, 0, 'jumper'], [586, 0, 'turner'],
    [628, 0, 'swimmer'], [856, 0, 'runner'], [884, 0, 'shield']] },
  { holds: [[15, 1533], [1623, 2212], [2257, 3266]], moves: [
    // Scout opens the crown and flue gates, then goes home.
    [170, 0, 'climber'], [530, 0, 'jumper'], [601, 0, 'digger'], [693, 0, 'basher'],
    [836, 0, 'floater'], [1156, 0, 'runner'], [1199, 0, 'swimmer'], [1288, 0, 'shield'],
    // Lookout turns the line. Two volunteers make the permanent kiln route.
    [1680, 1, 'blocker'], [1866, 2, 'builder'], [2055, 2, 'platformer'], [2212, 2, 'stoner'],
    [2988, 3, 'miner'], [3176, 3, 'bomber'], [3719, 1, 'walker'], [3732, 1, 'turner'],
  ] },
];

for (const [index, { moves, holds }] of relays.entries()) {
  const level = UNDERBOUGH[index];
  test(`${level.name}: the relay wins, but dropping any one job from this route misses quota`, () => {
    for (const omit of [null, ...Object.keys(level.skills)]) {
      let next = 0;
      const g = run(new Game(level), game => {
        game.releaseHeld = holds.some(([start, end]) => start <= game.tick && game.tick < end);
        if (moves[next]?.[0] !== game.tick) return;
        const [, id, skill] = moves[next++];
        if (skill !== omit) {
          const assigned = game.assign(id, skill);
          if (!omit) assert.ok(assigned, `${skill} rejected at tick ${game.tick}`);
        }
      });
      if (omit) assert.equal(g.status, 'lost', `reference route still works without ${omit}`);
      else {
        assert.equal(g.status, 'won');
        assert.equal(g.saved, level.need);
        assert.equal(g.openGates.size, level.gates.length);
        assert.equal(next, moves.length);
      }
    }
  });
}

function fixture(overrides = {}) {
  return new Game({ total: 1, need: 1, time: 30, spawn: [100, 250], exit: [800, 300],
    terrain: [[0, 300, 960, 140]], skills: { floater: 2, blocker: 2, bomber: 2, basher: 2, miner: 2, digger: 2, builder: 2 }, ...overrides });
}

function until(game, predicate) {
  game.start();
  for (let i = 0; i < 900 && !predicate(); i++) game.update();
  assert.ok(predicate(), 'condition must be reached');
}

test('fatal fall boundary and midair floaters', () => {
  for (const [distance, floating, saved, ledge] of [[100, false, 1], [101, false, 0], [210, true, 1], [100, false, 1, true], [101, false, 0, true]]) {
    const game = fixture({ spawn: [100, 300 - distance - (ledge ? 20 : 0)], exit: [180, 300],
      terrain: [...(ledge ? [[0, 300 - distance, 140, 10]] : []), [0, 300, 960, 140]] });
    run(game, g => { if (floating && g.lemmings.length) g.assign(0, 'floater'); });
    assert.equal(game.saved, saved, `fall ${distance}, floater ${floating}, ledge ${!!ledge}`);
  }
});

test('invalid and duplicate assignments do not spend inventory', () => {
  const game = fixture();
  until(game, () => game.released === 1);
  assert.equal(game.assign(999, 'floater'), false);
  assert.equal(game.assign(0, 'builder'), false, 'cannot build in midair');
  assert.equal(game.skills.builder, 2);
  assert.equal(game.assign(0, 'floater'), true);
  assert.equal(game.assign(0, 'floater'), false);
  assert.equal(game.skills.floater, 1);
  until(game, () => game.lemmings[0].state === 'walk');
  assert.equal(game.assign(0, 'blocker'), true);
  assert.equal(game.assign(0, 'builder'), false, 'a blocker cannot be reassigned a ground task');
  assert.equal(game.skills.builder, 2);
});

test('a timed bomber removes earth, preserves steel, and consumes only itself', () => {
  const game = fixture({ terrain: [[0, 300, 960, 140], [110, 290, 8, 40, 2]] });
  until(game, () => game.lemmings[0]?.state === 'walk');
  game.assign(0, 'blocker');
  game.assign(0, 'bomber');
  for (let i = 0; i < 89; i++) game.update();
  assert.equal(game.dead, 0);
  assert.equal(game.at(100, 300), 1);
  game.update();
  assert.equal(game.dead, 1);
  assert.equal(game.at(100, 300), 0);
  assert.equal(game.at(113, 300), 2);
});

test('all excavating skills stop at steel', () => {
  for (const skill of ['basher', 'miner', 'digger']) {
    const game = fixture({ terrain: [[0, 300, 960, 140, 2], [110, 275, 20, 25, 2]] });
    until(game, () => game.lemmings[0]?.state === 'walk');
    const before = game.terrain.slice();
    assert.equal(game.assign(0, skill), true);
    for (let i = 0; i < 20; i++) game.update();
    assert.deepEqual(game.terrain, before);
    assert.notEqual(game.lemmings[0].state, skill);
  }
});

test('nuke stops new releases, ends the attempt, and also works before the first spawn', () => {
  for (const spawnFirst of [false, true]) {
    const game = fixture({ total: 10 });
    game.start();
    if (spawnFirst) until(game, () => game.released === 2);
    const released = game.released;
    game.nuke();
    run(game);
    assert.equal(game.released, released);
    assert.equal(game.dead, released);
    assert.equal(game.status, 'lost');
  }
});

test('the timer ends blocked attempts and a new game restores terrain and skills', () => {
  const game = fixture({ time: 2 });
  run(game, g => { if (g.lemmings[0]?.state === 'walk') g.assign(0, 'blocker'); });
  assert.equal(game.tick, 60);
  assert.equal(game.status, 'lost');
  assert.equal(game.dead, 1);
  const fresh = fixture({ time: 2 });
  assert.equal(fresh.skills.blocker, 2);
  assert.equal(fresh.tick, 0);
  assert.equal(fresh.at(100, 300), 1);
});
