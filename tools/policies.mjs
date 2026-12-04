// Scripted player policies for each level's documented routes, keyed by level id.
// Each policy is called before every tick with the game; it may only call public inputs.
const first = (g, test) => g.lemmings.find(w => w.alive && test(w));
const once = (g, skill, count, test) => {
  const w = first(g, test);
  if (w && g.skills[skill] === count) g.assign(w.id, skill);
};

export const policies = {
  'way-is-down': [
    g => once(g, 'digger', 4, w => w.state === 'walk' && w.x === 300 && w.y === 140),
    g => { once(g, 'digger', 4, w => w.state === 'walk' && w.x === 300 && w.y === 140);
      once(g, 'digger', 3, w => w.state === 'walk' && w.x === 500 && w.y === 300); },
  ],
  'knock-knock': [
    g => { once(g, 'basher', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 412 && w.y === 200);
      once(g, 'digger', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 780 && w.y === 200); },
    g => { once(g, 'digger', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 330 && w.y === 200);
      once(g, 'basher', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 622 && w.y === 300); },
  ],
  'silver-seams': [
    g => { once(g, 'digger', 3, w => w.state === 'walk' && w.x === 545 && w.y === 150);
      once(g, 'basher', 4, w => w.state === 'walk' && w.dir === 1 && w.x === 752 && w.y === 240); },
    g => { once(g, 'digger', 3, w => w.state === 'walk' && w.x === 135 && w.y === 150);
      once(g, 'basher', 4, w => w.state === 'walk' && w.dir === 1 && w.x === 432 && w.y === 240);
      once(g, 'basher', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 752 && w.y === 240); },
  ],
  'mind-the-gap': [
    g => { once(g, 'builder', 5, w => w.state === 'walk' && w.dir === 1 && w.x === 392 && w.y === 290);
      once(g, 'basher', 3, w => w.state === 'walk' && w.dir === 1 && w.x >= 472 && w.y < 280); },
    g => { once(g, 'builder', 5, w => w.state === 'walk' && w.dir === 1 && w.x === 204 && w.y === 290);
      once(g, 'builder', 4, w => w.state === 'walk' && w.dir === 1 && w.x >= 300 && w.y === 258);
      once(g, 'builder', 3, w => w.state === 'walk' && w.dir === 1 && w.x >= 396 && w.y === 226);
      once(g, 'digger', 3, w => w.state === 'walk' && w.x === 700 && w.y === 230); },
  ],
  'hold-the-line': [
    g => { once(g, 'blocker', 3, w => w.state === 'walk' && w.x === 66 && w.y === 200);
      once(g, 'builder', 5, w => w.state === 'walk' && w.dir === 1 && w.x === 514 && w.y === 200);
      once(g, 'builder', 4, w => w.state === 'walk' && w.dir === 1 && w.x >= 600 && w.y === 168);
      once(g, 'basher', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 792 && w.y === 210);
      once(g, 'digger', 3, w => w.state === 'walk' && w.x === 880 && w.y === 210); },
    g => { once(g, 'blocker', 3, w => w.state === 'walk' && w.x === 66 && w.y === 200);
      once(g, 'builder', 5, w => w.state === 'walk' && w.dir === 1 && w.x === 514 && w.y === 200);
      once(g, 'builder', 4, w => w.state === 'walk' && w.dir === 1 && w.x >= 600 && w.y === 168);
      once(g, 'builder', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 712 && w.y === 210);
      once(g, 'digger', 3, w => w.state === 'walk' && w.x === 880 && w.y === 210); },
  ],
  'stop-digging': [
    g => { once(g, 'digger', 3, w => w.state === 'walk' && w.x === 248 && w.y === 140);
      once(g, 'walker', 3, w => w.state === 'digger' && w.y >= 230); },
    g => { once(g, 'blocker', 3, w => w.state === 'walk' && w.x === 66 && w.y === 140);
      once(g, 'builder', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 412 && w.y === 140);
      once(g, 'basher', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 692 && w.y === 150);
      if (g.released === g.level.total && g.lemmings.every(w => !w.alive || w.state === 'blocker')) g.nuke(); },
  ],
  moonpool: [
    g => { once(g, 'blocker', 3, w => w.state === 'walk' && w.x === 100 && w.y === 260);
      once(g, 'builder', 4, w => w.state === 'walk' && w.dir === 1 && w.x === 374 && w.y === 260);
      once(g, 'builder', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 554 && w.y === 240);
      once(g, 'digger', 3, w => w.state === 'walk' && w.x === 800 && w.y === 270);
      if (g.released === g.level.total && g.lemmings.every(w => !w.alive || w.state === 'blocker')) g.nuke(); },
    g => { once(g, 'digger', 3, w => w.state === 'walk' && w.x === 150 && w.y === 260);
      once(g, 'walker', 3, w => w.state === 'digger' && w.y >= 358);
      if (g.skills.walker === 2) once(g, 'basher', 3, w => w.state === 'walk' && w.dir === 1 && w.y >= 356 && w.y <= 362); },
  ],
  'dandelion-descent': [
    g => { for (const w of g.lemmings) if (w.alive && w.id < 8 && !w.floater) g.assign(w.id, 'floater');
      once(g, 'builder', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 1154 && w.y === 390);
      once(g, 'basher', 3, w => w.state === 'walk' && w.dir === 1 && w.x >= 1258 && w.x <= 1266 && w.y <= 390); },
    g => { once(g, 'blocker', 3, w => w.state === 'walk' && w.x === 126 && w.y === 120);
      once(g, 'digger', 4, w => w.state === 'walk' && w.dir === 1 && w.x === 450 && w.y === 120);
      once(g, 'digger', 3, w => w.state === 'walk' && w.dir === -1 && w.x === 300 && w.y === 210);
      once(g, 'builder', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 1154 && w.y === 390);
      once(g, 'basher', 3, w => w.state === 'walk' && w.dir === 1 && w.x >= 1258 && w.x <= 1266 && w.y <= 390);
      const lookout = g.lemmings.find(w => w.alive && w.state === 'blocker');
      if (lookout && g.released === g.level.total && g.lemmings.filter(w => w.alive).every(w => w === lookout || w.y >= 300)) {
        g.assign(lookout.id, 'walker'); g.assign(lookout.id, 'floater');
      } },
  ],
  'catch-the-breeze': [
    g => { for (const w of g.lemmings) if (w.alive && !w.floater) g.assign(w.id, 'floater'); },
    g => { once(g, 'digger', 3, w => w.state === 'walk' && w.x === 800 && w.y === 130);
      once(g, 'digger', 2, w => w.state === 'walk' && w.dir === -1 && w.x === 740 && w.y === 220);
      once(g, 'walker', 3, w => w.state === 'digger' && w.y >= 300);
      if (g.skills.walker === 2) once(g, 'basher', 2, w => w.state === 'walk' && w.dir === -1 && w.y >= 299 && w.x < 750);
      const digging = g.lemmings.some(w => w.alive && w.state === 'basher');
      if (!digging) once(g, 'builder', 2, w => w.state === 'walk' && w.dir === -1 && w.x <= 694 && w.x >= 684 && w.y >= 298);
      if (g.skills.builder === 1) once(g, 'blocker', 2, w => w.state === 'walk' && w.dir === -1 && w.x <= 699 && w.x >= 694 && w.y >= 298);
      if (g.lemmings.some(w => w.alive && w.x < 600)) once(g, 'walker', 2, w => w.state === 'blocker'); },
  ],
  'ironroot-ridge': [
    g => { for (const w of g.lemmings) if (w.alive && w.id < 8) { if (!w.floater) g.assign(w.id, 'floater'); if (!w.climber) g.assign(w.id, 'climber'); } },
    g => { once(g, 'blocker', 2, w => w.state === 'walk' && w.x === 254 && w.y === 90);
      once(g, 'digger', 2, w => w.state === 'walk' && w.dir === -1 && w.x === 150 && w.y === 90);
      once(g, 'walker', 2, w => w.state === 'digger' && w.y >= 150);
      if (g.skills.walker === 1) once(g, 'basher', 3, w => w.state === 'walk' && w.dir === 1 && w.y >= 148 && w.y <= 156 && w.x < 170);
      once(g, 'builder', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 316 && w.y === 220);
      once(g, 'builder', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 422 && w.y === 190);
      once(g, 'basher', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 692 && w.y === 220);
      if (g.saved === 8 && !g.nuking) g.nuke(); },
  ],
};
