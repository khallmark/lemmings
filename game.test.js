import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from './engine.js';
import { LEVELS, SKILLS, CHAPTERS, INTRODUCTIONS } from './levels.js';
import { ROUTES } from './routes.js';
import { Playback, Records, layoutHash, playable, score } from './replay.js';

function run(game, act = () => {}) {
  game.start();
  for (let tick = 0; tick < game.level.time * 30 + 1 && game.status === 'running'; tick++) {
    act(game);
    game.update();
  }
  return game;
}

const play = (level, inputs) => { const playback = new Playback(inputs); return run(new Game(level), g => playback.drive(g)); };
const unlockedBefore = index => new Set(LEVELS.slice(0, index + 1)
  .filter(level => level.introduces.type === 'skill').map(level => level.introduces.id));

// Every documented route is real player input, recorded from the engine. It must
// win with the inventory the level ships, and replay to the same result.
for (const [index, level] of LEVELS.entries()) {
  for (const route of ROUTES[level.id]) {
    test(`level ${index + 1} ${level.name}: “${route.name}” wins`, () => {
      const game = play(level, route.inputs);
      assert.equal(game.status, 'won', `${game.saved}/${level.need} rescued`);
      assert.equal(game.saved, route.saved);
      assert.deepEqual(game.inputs, route.inputs, 'every recorded input is accepted again');
    });
  }
}

test('doing nothing loses every level', () => {
  for (const level of LEVELS) assert.equal(run(new Game(level)).status, 'lost', level.name);
});

test('each level introduces one new thing, with briefing copy, in skill order', () => {
  const seen = new Set();
  for (const level of LEVELS) {
    const key = `${level.introduces.type}:${level.introduces.id}`;
    assert.ok(!seen.has(key), `${level.name} repeats ${key}`);
    seen.add(key);
    assert.ok(INTRODUCTIONS[key], `${key} needs briefing copy`);
  }
  const order = LEVELS.filter(l => l.introduces.type === 'skill').map(l => l.introduces.id);
  assert.deepEqual(order, SKILLS.slice(0, order.length).map(s => s.id), 'the tray order is the order skills arrive');
  assert.equal(new Set(LEVELS.map(l => l.id)).size, LEVELS.length, 'level ids are unique');
});

test('inventories are just enough and every unlocked skill has a job', () => {
  for (const [index, level] of LEVELS.entries()) {
    const chapter = CHAPTERS.find(c => c.number === level.chapter);
    const unlocked = unlockedBefore(index);
    const newest = [...unlocked].slice(-(chapter.newestCount || 2));
    assert.deepEqual(new Set(Object.keys(level.skills)), unlocked, `${level.name} offers exactly the unlocked skills`);
    const runs = ROUTES[level.id].map(route => play(level, route.inputs));
    for (const id of unlocked) {
      const most = Math.max(...runs.map(g => level.skills[id] - g.skills[id]));
      // Only one-per-gnome abilities may rest, and only where the level says so.
      const rests = (level.rests || []).includes(id);
      assert.ok(!rests || ['floater', 'climber', 'swimmer', 'runner', 'shield'].includes(id), `${level.name}: ${id} cannot rest`);
      assert.ok(rests ? most === 0 : most > 0, `${level.name}: ${rests ? 'a resting skill is used' : `no documented route uses ${id}`}`);
      const margin = chapter.newestMargin !== undefined && newest.includes(id) ? chapter.newestMargin : chapter.skillMargin;
      assert.equal(level.skills[id], most + margin, `${level.name}: ${id} inventory`);
    }
    const best = Math.max(...runs.map(g => g.saved));
    assert.equal(level.need, Math.round(best * chapter.rescueShare), `${level.name}: rescue target`);
  }
});

test('every level can be solved without losing anyone, and every solution costs the same', () => {
  for (const level of LEVELS) {
    const runs = ROUTES[level.id].map(route => play(level, route.inputs));
    // A loss is only allowed as a planned volunteer, such as a Boomer or a Stoner.
    assert.equal(Math.max(...runs.map(g => g.saved)), level.total, `${level.name}: no route saves everyone`);
    const costs = ROUTES[level.id].map(route => route.inputs.filter(input => input[1] === 'assign').length);
    assert.equal(new Set(costs).size, 1, `${level.name}: routes use ${costs.join(' vs ')} skills`);
  }
});

test('jobs are slower than walking, so the crowd catches up with a worker', () => {
  // A Stacker on open ground is overtaken by the gnome released after it.
  const level = { total: 2, need: 2, time: 60, spawn: [100, 270], exit: [900, 300], skills: { builder: 1 },
    terrain: [[0, 300, 960, 40]] };
  let builder, follower;
  run(new Game(level), g => {
    if (g.tick === 60) assert.ok(g.assign(0, 'builder'));
    // While the stair is still growing, the second gnome has already passed its builder.
    if (g.tick === 240) [builder, follower] = g.lemmings.map(w => ({ ...w }));
  });
  assert.equal(builder.state, 'builder');
  assert.ok(follower.x > builder.x, `follower at ${follower.x} stayed behind the builder at ${builder.x}`);
});

test('routes move the crowd through height as well as across', () => {
  for (const level of LEVELS) for (const route of ROUTES[level.id]) {
    const game = new Game(level), playback = new Playback(route.inputs);
    const top = new Map(), bottom = new Map();
    run(game, g => {
      playback.drive(g);
      for (const w of g.lemmings) if (w.alive && w.state !== 'fall') {
        top.set(w.id, Math.min(top.get(w.id) ?? Infinity, w.y));
        bottom.set(w.id, Math.max(bottom.get(w.id) ?? -Infinity, w.y));
      }
    });
    const climbed = Math.max(...[...top.keys()].map(id => bottom.get(id) - top.get(id)));
    assert.ok(climbed >= 60, `${level.name} / ${route.name}: only ${climbed} px of height`);
  }
});

test('a replay reproduces the run exactly and scores rank rescues first', () => {
  const level = LEVELS.find(l => l.id === 'dandelion-descent');
  const [floaters, cascade] = ROUTES[level.id];
  const first = play(level, cascade.inputs);
  const again = play(level, first.inputs);
  assert.deepEqual([again.saved, again.dead, again.tick], [first.saved, first.dead, first.tick]);
  const fewer = play(level, floaters.inputs);
  assert.ok(score(first) > score(fewer), 'one more gnome outranks unused skills and time');
});

test('records keep a top five of wins, the last five attempts, and mark changed layouts', () => {
  const storage = new Map();
  const local = { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) };
  const records = new Records(local);
  const level = LEVELS[0], [slow, fast] = ROUTES[level.id];
  assert.equal(records.add(run(new Game(level))).rank, 0, 'losses are kept but never ranked');
  const ranks = [];
  for (let i = 0; i < 3; i++) for (const route of [slow, fast]) ranks.push(records.add(play(level, route.inputs), i * 10 + ranks.length).rank);
  const saved = new Records(local).level(level.id);
  assert.equal(saved.recent.length, 5);
  assert.equal(saved.scores.length, 5);
  assert.ok(saved.scores.every((s, i) => !i || saved.scores[i - 1].score >= s.score));
  assert.ok(playable(level, saved.scores[0]));
  assert.ok(!playable({ ...level, exit: [level.exit[0] + 1, level.exit[1]] }, saved.scores[0]), 'moved terrain makes old replays stale');
  assert.equal(layoutHash({ ...level, hint: 'reworded' }), layoutHash(level), 'rewording a hint keeps replays');
  const replayed = play(level, saved.scores[0].inputs);
  assert.equal(score(replayed), saved.scores[0].score);
});

test('a full storage quota drops old attempts instead of losing the new record', () => {
  let limit = Infinity;
  const storage = new Map();
  const local = { getItem: k => storage.get(k) ?? null, setItem: (k, v) => { if (v.length > limit) throw new Error('quota'); storage.set(k, v); } };
  const records = new Records(local), level = LEVELS[0];
  for (let i = 0; i < 4; i++) records.add(run(new Game(level)), i);
  limit = storage.get('gnomes-v2-records').length;
  records.add(play(level, ROUTES[level.id][0].inputs), 10);
  const saved = new Records(local).level(level.id);
  assert.equal(saved.scores.length, 1, 'the winning run is kept');
  assert.ok(saved.recent.length < 5);
});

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
  const game = fixture({ time: 2, skills: { blocker: 2, walker: 1 } });
  run(game, g => { if (g.lemmings[0]?.state === 'walk') g.assign(0, 'blocker'); });
  assert.equal(game.tick, 60);
  assert.equal(game.status, 'lost');
  assert.equal(game.dead, 1);
  const stuck = run(fixture({ time: 2, skills: { blocker: 1 } }), g => { if (g.lemmings[0]?.state === 'walk') g.assign(0, 'blocker'); });
  assert.ok(stuck.tick < 60, 'a Stopper nobody can free does not hold the level open');
  assert.equal(stuck.status, 'lost');
  const fresh = fixture({ time: 2 });
  assert.equal(fresh.skills.blocker, 2);
  assert.equal(fresh.tick, 0);
  assert.equal(fresh.at(100, 300), 1);
});
