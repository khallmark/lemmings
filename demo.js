// Record player inputs against the simulation clock, not the render clock. A
// row is [tick, gnome ID, skill, repeat count, tick spacing]. Repeats target
// consecutive gnomes; 45 ticks is the normal entrance interval. Rows that land
// on the same tick retain their order (e.g. free a Stopper, then turn it).
function route(rows, holds = []) {
  const moves = new Map();
  for (const [tick, id, skill, count = 1, spacing = 45] of rows) {
    for (let i = 0; i < count; i++) {
      const at = tick + i * spacing;
      if (!moves.has(at)) moves.set(at, []);
      moves.get(at).push([id + i, skill]);
    }
  }
  return { moves, holds };
}

export const routes = {
  'A little breakthrough': route([[333, 0, 'basher']], [[15, 65]]),
  'Mind the gap': route([[327, 0, 'builder']]),
  'A softer landing': route([[15, 0, 'floater', 8]]),
  'Up and over': route([[15, 0, 'climber', 8]]),
  'The way is down': route([[63, 0, 'digger']]),
  'Taking the scenic route': route([[63, 0, 'miner']]),
  'Wrong way, little friends': route([[58, 0, 'blocker'], [448, 0, 'bomber']]),
  'Bring them home': route([[173, 0, 'basher'], [375, 0, 'builder'], [465, 0, 'climber', 2, 4], [514, 2, 'climber', 14]]),
  'The invention workshop': route([[255, 0, 'platformer']]),
  'A dip in the moonpool': route([[15, 0, 'swimmer', 8]]),
  'A hop, skip, and spring': route([[262, 0, 'jumper', 8]]),
  'Six seconds of courage': route([[247, 0, 'shield', 8]]),
  'Someone left the gate locked': route([[207, 0, 'basher']]),
  'A doorway through nowhere': route([[157, 0, 'basher']]),
  'Catch the eastern breeze': route([[15, 0, 'floater', 8]]),
  'Beat the furnace clock': route([[15, 0, 'runner', 8], [135, 0, 'shield', 8]]),
  'The gem behind you': route([[217, 0, 'turner', 8]]),
  'Nobody gets left behind': route([[52, 0, 'blocker'], [448, 0, 'walker'], [448, 0, 'turner']]),
  'Two bridges, no spare parts': route([[263, 0, 'platformer'], [503, 0, 'platformer']]),
  'The buried doorway': route([[63, 0, 'digger']]),
  'The flooded mine': route([[15, 0, 'swimmer', 12], [63, 0, 'miner']]),
  'The rooftop express': route([[15, 0, 'climber', 8]]),
  'Two treasures, two floors': route([[15, 0, 'floater', 10], [187, 0, 'digger']]),
  'The grand homecoming': route([[15, 0, 'swimmer', 12], [131, 0, 'basher'], [267, 0, 'builder'], [653, 0, 'shield', 2, 13], [711, 2, 'shield', 10]]),
  'The prism relay': route([[249, 0, 'basher']]),
  'West wind, deep water': route([[15, 0, 'floater', 8], [15, 0, 'swimmer', 8]]),
  'The clockwork sprint': route([[15, 0, 'runner', 10], [232, 0, 'shield', 10]]),
  'A little sacrifice': route([[284, 0, 'stoner', 2, 54]]),
  'Against the grain': route([[15, 0, 'runner', 8]]),
  'Special delivery': route([[153, 0, 'platformer'], [327, 0, 'basher']], [[15, 421]]),
  'Return to sender': route([[15, 0, 'runner', 8]]),
  'Assembly required': route([[15, 0, 'runner'], [184, 0, 'basher'], [311, 1, 'runner', 9], [436, 0, 'shield'], [700, 1, 'shield', 9]], [[15, 266]]),
  'Mind the mill': route([[217, 0, 'shield', 8]]),
  'Above the blades': route([[217, 0, 'builder'], [313, 0, 'platformer']], [[15, 441]]),
  'Pendulum post': route([[15, 0, 'swimmer', 8], [317, 0, 'shield', 8]]),
  'Clockwork garden': route([[213, 0, 'platformer'], [327, 0, 'runner'], [352, 0, 'shield'], [684, 1, 'runner', 9], [709, 1, 'shield', 9]], [[15, 327]]),
  'Six Seconds West': route([[29, 0, 'climber'], [359, 0, 'jumper'], [586, 0, 'turner'],
    [628, 0, 'swimmer'], [856, 0, 'runner'], [884, 0, 'shield']]),
  'The Hollow Bell': route([
    // Scout opens the crown and flue gates, then goes home.
    [170, 0, 'climber'], [530, 0, 'jumper'], [601, 0, 'digger'], [693, 0, 'basher'],
    [836, 0, 'floater'], [1156, 0, 'runner'], [1199, 0, 'swimmer'], [1288, 0, 'shield'],
    // Lookout turns the line. Two volunteers make the permanent kiln route.
    [1680, 1, 'blocker'], [1866, 2, 'builder'], [2055, 2, 'platformer'], [2212, 2, 'stoner'],
    [2988, 3, 'miner'], [3176, 3, 'bomber'], [3719, 1, 'walker'], [3732, 1, 'turner'],
  ], [[15, 1533], [1623, 2212], [2257, 3266]]),
};

export function driveDemo(game) {
  const { moves, holds } = routes[game.level.name];
  game.releaseHeld = holds.some(([start, end]) => start <= game.tick && game.tick < end);
  for (const [id, skill] of moves.get(game.tick) || []) game.assign(id, skill);
}
