// Scripted player policies for each level's documented routes, keyed by level id.
// Each policy is called before every tick with the game; it may only call public inputs.
const first = (g, test) => g.lemmings.find(w => w.alive && test(w));
// The matching gnome furthest along in its direction of travel.
const leader = (g, test) => g.lemmings.filter(w => w.alive && test(w)).sort((a, b) => b.x * b.dir - a.x * a.dir)[0];
const once = (g, skill, count, test) => {
  const w = first(g, test);
  if (w && g.skills[skill] === count) g.assign(w.id, skill);
};

export const policies = {
  'way-is-down': [
    g => once(g, 'digger', 3, w => w.state === 'walk' && w.x === 300 && w.y === 140),
    g => once(g, 'digger', 3, w => w.state === 'walk' && w.x === 600 && w.y === 140),
  ],
  'knock-knock': [
    g => { once(g, 'basher', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 412 && w.y === 200);
      once(g, 'digger', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 780 && w.y === 200); },
    g => { once(g, 'digger', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 330 && w.y === 200);
      once(g, 'basher', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 622 && w.y === 300); },
  ],
  'silver-seams': [
    g => { once(g, 'digger', 3, w => w.state === 'walk' && w.x === 545 && w.y === 150);
      once(g, 'basher', 4, w => w.state === 'walk' && w.dir === 1 && w.y === 210);
      once(g, 'basher', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 752 && w.y === 240); },
    g => { once(g, 'digger', 3, w => w.state === 'walk' && w.x === 135 && w.y === 150);
      once(g, 'basher', 4, w => w.state === 'walk' && w.dir === 1 && w.x === 432 && w.y === 240);
      once(g, 'basher', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 752 && w.y === 240); },
  ],
  'mind-the-gap': [
    g => { once(g, 'builder', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 250 && w.y === 290);
      once(g, 'basher', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 594 && w.y === 266); },
    g => { once(g, 'digger', 3, w => w.state === 'walk' && w.x === 200 && w.y === 290);
      once(g, 'builder', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 576 && w.y === 380); },
  ],
  'hold-the-line': [
    g => { once(g, 'blocker', 3, w => w.state === 'walk' && w.x === 66 && w.y === 200);
      once(g, 'digger', 4, w => w.state === 'walk' && w.dir === 1 && w.x === 440 && w.y === 200);
      if (g.released === g.level.total && g.lemmings.every(w => !w.alive || w.state === 'blocker' || w.y > 220)) once(g, 'digger', 3, w => w.state === 'blocker');
      once(g, 'basher', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 594 && w.y === 290); },
    g => { once(g, 'blocker', 3, w => w.state === 'walk' && w.x === 66 && w.y === 200);
      once(g, 'digger', 4, w => w.state === 'walk' && w.dir === 1 && w.x === 440 && w.y === 200);
      if (g.released === g.level.total && g.lemmings.every(w => !w.alive || w.state === 'blocker' || w.y > 220)) once(g, 'digger', 3, w => w.state === 'blocker');
      once(g, 'builder', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 516 && w.y === 290); },
  ],
  'stop-digging': [
    g => { once(g, 'digger', 3, w => w.state === 'walk' && w.x === 248 && w.y === 140);
      once(g, 'walker', 3, w => w.state === 'digger' && w.y >= 230);
      once(g, 'basher', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 396 && w.y === 230); },
    g => { once(g, 'builder', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 412 && w.y === 140);
      if (g.skills.builder === 2) once(g, 'blocker', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 396 && w.y === 140);
      if (g.skills.blocker === 2 && !g.lemmings.some(w => w.alive && w.state === 'builder')) once(g, 'walker', 3, w => w.state === 'blocker'); },
  ],
  moonpool: [
    g => { once(g, 'builder', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 374 && w.y === 260);
      if (g.skills.builder === 2) once(g, 'blocker', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 356 && w.y === 260);
      if (g.skills.blocker === 2 && !g.lemmings.some(w => w.alive && w.state === 'builder')) once(g, 'walker', 3, w => w.state === 'blocker'); },
    g => { once(g, 'digger', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 300 && w.y === 260);
      once(g, 'walker', 3, w => w.state === 'digger' && w.y >= 358);
      if (g.skills.walker === 2) once(g, 'basher', 3, w => w.state === 'walk' && w.dir === 1 && w.y >= 356 && w.y <= 362); },
  ],
  'dandelion-descent': [
    g => { for (const w of g.lemmings) if (w.alive && w.id < 8 && !w.floater) g.assign(w.id, 'floater');
      once(g, 'builder', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 696 && w.y === 400); },
    g => { once(g, 'blocker', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 490 && w.y === 100);
      once(g, 'digger', 4, w => w.state === 'walk' && w.dir === -1 && w.x === 180 && w.y === 100);
      once(g, 'walker', 5, w => w.state === 'digger' && w.y >= 181);
      const inside = w => w.state === 'blocker' || (w.y >= 150 && w.x > 170 && w.x < 190);
      if (g.released === g.level.total && g.lemmings.every(w => !w.alive || inside(w)))
        once(g, 'digger', 3, w => w.state === 'walk' && w.y >= 181 && w.x > 170 && w.x < 190);
      once(g, 'walker', 4, w => w.state === 'digger' && w.y >= 400);
      if (g.skills.walker === 3) once(g, 'basher', 3, w => w.state === 'walk' && w.dir === 1 && w.y === 400 && w.x < 200);
      once(g, 'builder', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 696 && w.y === 400);
      const lookout = g.lemmings.find(w => w.alive && w.state === 'blocker');
      if (lookout && g.skills.basher === 2 && g.lemmings.every(w => !w.alive || w === lookout || w.y >= 380)) {
        g.assign(lookout.id, 'walker'); g.assign(lookout.id, 'floater');
      } },
  ],
  'catch-the-breeze': [
    g => { for (const w of g.lemmings) if (w.alive && w.id < 7 && !w.floater) g.assign(w.id, 'floater');
    },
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
    g => { once(g, 'blocker', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 322 && w.y === 90);
      once(g, 'digger', 2, w => w.state === 'walk' && w.dir === -1 && w.x === 140 && w.y === 90);
      once(g, 'walker', 4, w => w.state === 'digger' && w.y >= 150);
      if (g.skills.walker === 3) once(g, 'basher', 3, w => w.state === 'walk' && w.dir === 1 && w.y >= 148 && w.y <= 156 && w.x < 160);
      for (const w of g.lemmings) if (w.alive && w.state === 'walk' && w.y === 220 && !w.climber && g.skills.climber > 1) g.assign(w.id, 'climber');
      if (g.saved === 7 && !g.nuking) g.nuke(); },
    g => { once(g, 'blocker', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 322 && w.y === 90);
      once(g, 'digger', 2, w => w.state === 'walk' && w.dir === -1 && w.x === 140 && w.y === 90);
      once(g, 'walker', 4, w => w.state === 'digger' && w.y >= 150);
      if (g.skills.walker === 3) once(g, 'basher', 3, w => w.state === 'walk' && w.dir === 1 && w.y >= 148 && w.y <= 156 && w.x < 160);
      const lookout = g.lemmings.find(w => w.alive && w.state === 'blocker' && w.y === 90);
      if (lookout && g.released === g.level.total && g.lemmings.every(w => !w.alive || w === lookout || w.y >= 200)) {
        g.assign(lookout.id, 'walker'); g.assign(lookout.id, 'floater');
      }
      once(g, 'builder', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 316 && w.y === 220);
      if (g.skills.builder === 2) once(g, 'blocker', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 300 && w.y === 220);
      once(g, 'builder', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 422 && w.y === 190);
      if (g.skills.builder === 1 && g.skills.walker === 2 && !g.lemmings.some(w => w.alive && w.state === 'builder'))
        once(g, 'walker', 2, w => w.state === 'blocker' && w.y === 220);
      once(g, 'basher', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 692 && w.y === 220); },
  ],
  'going-up': [
    g => { once(g, 'digger', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 650 && w.y === 160);
      once(g, 'walker', 2, w => w.state === 'digger' && w.y >= 190);
      if (g.skills.walker === 1) once(g, 'basher', 3, w => w.state === 'walk' && w.dir === 1 && w.y === 190 && w.x < 700);
      once(g, 'basher', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 732 && w.y === 190); },
    g => { if (g.lemmings.some(w => w.y >= 470)) once(g, 'blocker', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 412 && w.y === 400);
      once(g, 'builder', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 564 && w.y === 160);
      once(g, 'builder', 2, w => w.state === 'walk' && w.dir === 1 && w.x >= 660 && w.x <= 664 && w.y === 128);
      if (g.skills.builder === 1 && !g.lemmings.some(w => w.alive && w.state === 'builder')) once(g, 'walker', 2, w => w.state === 'blocker'); },
  ],
  'over-the-top': [
    g => { once(g, 'digger', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 200 && w.y === 226);
      const scout = g.lemmings[0];
      if (scout?.alive && !scout.climber) { g.assign(0, 'climber'); g.assign(0, 'floater'); }
      once(g, 'builder', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 650 && w.y === 320);
      if (g.skills.builder === 1) once(g, 'basher', 2, w => w.state === 'walk' && w.dir === 1 && w.x >= 452 && w.x <= 456 && w.y === 320); },
    g => { once(g, 'digger', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 200 && w.y === 226);
      if (g.released === g.level.total) once(g, 'basher', 2, w => w.state === 'walk' && w.dir === 1 && w.x >= 452 && w.x <= 456 && w.y === 320);
      once(g, 'builder', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 650 && w.y === 320);
      if (g.skills.builder === 1) once(g, 'blocker', 2, w => w.state === 'walk' && w.dir === 1 && w.x >= 600 && w.x <= 646 && w.y === 320);
      if (g.skills.blocker === 1 && !g.lemmings.some(w => w.alive && w.state === 'builder')) once(g, 'walker', 2, w => w.state === 'blocker'); },
  ],
  'gem-behind-you': [
    g => { once(g, 'builder', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 650 && w.y === 320);
      if (g.skills.builder === 1) once(g, 'blocker', 2, w => w.state === 'walk' && w.dir === 1 && w.x >= 600 && w.x <= 646 && w.y === 320);
      if (g.skills.blocker === 1 && !g.lemmings.some(w => w.alive && w.state === 'builder')) once(g, 'walker', 2, w => w.state === 'blocker');
      const scout = g.lemmings[2];
      if (scout?.alive && !scout.climber) { g.assign(2, 'climber'); g.assign(2, 'floater'); } },
    g => { once(g, 'builder', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 650 && w.y === 320);
      if (g.skills.builder === 1) once(g, 'blocker', 2, w => w.state === 'walk' && w.dir === 1 && w.x >= 600 && w.x <= 646 && w.y === 320);
      if (g.skills.blocker === 1 && !g.lemmings.some(w => w.alive && w.state === 'builder')) once(g, 'walker', 2, w => w.state === 'blocker');
      once(g, 'digger', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 810 && w.y === 300);
      once(g, 'basher', 2, w => w.state === 'walk' && w.dir === 1 && w.x >= 820 && w.x <= 826 && w.y === 350); },
  ],
  'about-face': [
    g => { const scout = g.lemmings[1];
      if (scout?.alive && !scout.climber) { g.assign(1, 'climber'); g.assign(1, 'floater'); }
      once(g, 'turner', 2, w => w.id === 1 && w.state === 'walk' && w.dir === 1 && w.x === 400 && w.y === 200);
      once(g, 'digger', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 600 && w.y === 200);
      once(g, 'builder', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 700 && w.y === 310); },
    g => { once(g, 'blocker', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 500 && w.y === 200);
      once(g, 'digger', 2, w => w.state === 'walk' && w.dir === -1 && w.x === 230 && w.y === 200);
      once(g, 'basher', 2, w => w.state === 'walk' && w.dir === 1 && w.x >= 250 && w.x <= 256 && w.y === 296);
      if (g.released === g.level.total && g.lemmings.every(w => !w.alive || w.state === 'blocker' || w.y >= 280)) once(g, 'walker', 2, w => w.state === 'blocker');
      once(g, 'builder', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 700 && w.y === 310); },
  ],
  'scenic-route': [
    g => { const scout = g.lemmings[1];
      if (scout?.alive && !scout.climber) { g.assign(1, 'climber'); g.assign(1, 'floater'); }
      once(g, 'turner', 2, w => w.id === 1 && w.state === 'walk' && w.dir === 1 && w.x === 230 && w.y === 150);
      once(g, 'miner', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 240 && w.y === 150);
      once(g, 'builder', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 650 && w.y === 330);
      const rear = leader(g, w => w.state === 'walk' && w.dir === 1 && w.x >= 560 && w.x <= 646 && w.y === 330);
      if (g.skills.builder === 1 && rear && g.skills.blocker === 2) g.assign(rear.id, 'blocker');
      if (g.skills.blocker === 1 && !g.lemmings.some(w => w.alive && w.state === 'builder')) once(g, 'walker', 3, w => w.state === 'blocker'); },
    g => { once(g, 'digger', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 260 && w.y === 150);
      if (g.released === g.level.total && g.lemmings.every(w => !w.alive || w.y >= 220)) once(g, 'digger', 2, w => w.state === 'walk' && w.x === 240 && w.y === 220);
      once(g, 'walker', 3, w => w.state === 'digger' && w.y >= 328);
      if (g.skills.walker === 2) once(g, 'basher', 2, w => w.state === 'walk' && w.dir === 1 && w.y === 328 && w.x < 260);
      once(g, 'builder', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 650 && w.y === 330);
      const rear = leader(g, w => w.state === 'walk' && w.dir === 1 && w.x >= 560 && w.x <= 646 && w.y === 330);
      if (g.skills.builder === 1 && rear && g.skills.blocker === 2) g.assign(rear.id, 'blocker');
      if (g.skills.blocker === 1 && !g.lemmings.some(w => w.alive && w.state === 'builder')) once(g, 'walker', 2, w => w.state === 'blocker'); },
  ],
  'locked-gate': [
    g => { once(g, 'miner', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 225 && w.y === 150);
      once(g, 'blocker', 2, w => w.state === 'walk' && w.dir === -1 && w.x === 206 && w.y === 150);
      once(g, 'builder', 3, w => w.state === 'walk' && w.dir === 1 && w.x === 548 && w.y === 326);
      once(g, 'builder', 2, w => w.state === 'walk' && w.dir === 1 && w.x >= 640 && w.x <= 644 && w.y === 294);
      if (g.released === g.level.total && g.lemmings.every(w => !w.alive || w.state === 'blocker' || w.y >= 240)) once(g, 'walker', 2, w => w.state === 'blocker'); },
    g => { const scout = g.lemmings[1];
      if (scout?.alive && !scout.climber) { g.assign(1, 'climber'); g.assign(1, 'floater'); }
      once(g, 'turner', 2, w => w.id === 1 && w.state === 'walk' && w.dir === 1 && w.x === 222 && w.y === 150);
      once(g, 'digger', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 300 && w.y === 150);
      once(g, 'basher', 2, w => w.state === 'walk' && w.dir === 1 && w.x >= 330 && w.x <= 336 && w.y === 248); },
  ],
  'up-the-chimney': [
    g => { once(g, 'miner', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 300 && w.y === 150);
      once(g, 'basher', 2, w => w.state === 'walk' && w.dir === 1 && w.x >= 560 && w.x <= 566 && w.y === 270);
      // Once the first gnome is over the lip, the next one holds it.
      const next = leader(g, w => w.state === 'walk' && w.dir === 1 && w.x >= 600 && w.x < 660 && w.y === 270);
      if (next && g.skills.blocker === 2 && g.lemmings.some(w => w.x > 660)) g.assign(next.id, 'blocker');
      once(g, 'builder', 3, w => w.state === 'walk' && w.dir === -1 && w.x >= 748 && w.x <= 756 && w.y === 330);
      once(g, 'turner', 2, w => w.state === 'walk' && w.dir === -1 && w.y === 298 && w.x < 662);
      if (g.skills.turner === 1) once(g, 'builder', 2, w => w.state === 'walk' && w.dir === 1 && w.y === 298 && w.x < 662);
      if (g.skills.builder === 1 && !g.lemmings.some(w => w.alive && w.state === 'builder')) once(g, 'walker', 2, w => w.state === 'blocker'); },
    g => { const scout = g.lemmings[0];
      if (scout?.alive && !scout.climber) { g.assign(0, 'climber'); g.assign(0, 'floater'); }
      once(g, 'digger', 2, w => w.id > 0 && w.state === 'walk' && w.dir === 1 && w.x === 260 && w.y === 150);
      once(g, 'builder', 3, w => w.state === 'walk' && w.dir === -1 && w.x >= 748 && w.x <= 756 && w.y === 330);
      once(g, 'turner', 2, w => w.state === 'walk' && w.dir === -1 && w.y === 298 && w.x < 662);
      if (g.skills.turner === 1) once(g, 'builder', 2, w => w.state === 'walk' && w.dir === 1 && w.y === 298 && w.x < 662);
      if (g.skills.builder === 1 && !g.lemmings.some(w => w.alive && w.state === 'builder'))
        once(g, 'basher', 2, w => w.state === 'walk' && w.dir === 1 && w.x >= 560 && w.x <= 566 && w.y === 270); },
  ],
  'hop-to-it': [
    g => { once(g, 'miner', 2, w => w.state === 'walk' && w.dir === 1 && w.x === 50 && w.y === 180);
      if (g.skills.miner === 1 && !g.lemmings.some(w => w.state === 'miner'))
        once(g, 'basher', 2, w => w.state === 'walk' && w.dir === 1 && w.y >= 266 && w.y <= 270 && w.x >= 222 && w.x <= 240);
      once(g, 'builder', 1, w => w.state === 'walk' && w.dir === 1 && w.y === 300 && w.x >= 294 && w.x <= 298);
      const next = leader(g, w => w.state === 'walk' && w.dir === 1 && w.y === 300 && w.x >= 266 && w.x < 290);
      if (next && g.skills.blocker === 1 && g.lemmings.some(w => w.state === 'builder')) g.assign(next.id, 'blocker');
      once(g, 'jumper', 2, w => w.state === 'walk' && w.dir === 1 && w.y === 272 && w.x >= 366 && w.x < 380);
      if (g.openGates.size) once(g, 'walker', 1, w => w.state === 'blocker');
      if (g.skills.walker === 0) once(g, 'basher', 1, w => w.state === 'walk' && w.dir === 1 && w.y === 272 && w.x >= 372 && w.x < 380); },
    g => { const scout = g.lemmings[0];
      if (scout?.alive && scout.state === 'walk' && scout.dir === -1 && g.skills.turner === 1) { g.assign(0, 'turner'); g.assign(0, 'floater'); }
      once(g, 'digger', 1, w => w.id > 0 && w.state === 'walk' && w.x === 160 && w.y === 180);
      once(g, 'builder', 1, w => w.id === 0 && w.state === 'walk' && w.dir === 1 && w.y === 300 && w.x >= 294 && w.x <= 298);
      if (g.skills.builder === 0) once(g, 'climber', 1, w => w.id === 0 && w.state === 'walk' && w.dir === 1 && w.y < 300 && w.x > 320);
      // Smash out of the shaft once the stair stands, so the crowd cannot overtake its builder.
      if (g.skills.builder === 0 && !g.lemmings.some(w => w.state === 'builder'))
        once(g, 'basher', 2, w => w.state === 'walk' && w.dir === 1 && w.y === 270 && w.x >= 155 && w.x <= 165);
      if (g.openGates.size) once(g, 'basher', 1, w => w.state === 'walk' && w.dir === 1 && w.y === 272 && w.x >= 372 && w.x < 380); },
  ],
  'springtide': [
    g => { once(g, 'basher', 1, w => w.state === 'walk' && w.dir === 1 && w.y === 230 && w.x >= 290 && w.x <= 296);
      once(g, 'builder', 1, w => w.state === 'walk' && w.dir === 1 && w.y === 302 && w.x >= 414 && w.x <= 418);
      const next = leader(g, w => w.state === 'walk' && w.dir === 1 && w.y === 302 && w.x >= 345 && w.x < 412);
      if (next && g.skills.blocker === 1 && g.lemmings.some(w => w.state === 'builder')) g.assign(next.id, 'blocker');
      if (g.skills.builder === 0 && !g.lemmings.some(w => w.state === 'builder') && g.crystals.size) once(g, 'walker', 1, w => w.state === 'blocker');
      once(g, 'digger', 1, w => w.state === 'walk' && w.y === 252 && w.x >= 726 && w.x <= 734); },
    g => { once(g, 'jumper', 2, w => w.state === 'walk' && w.dir === 1 && w.y === 230 && w.x === 270);
      const scout = g.lemmings.find(w => w.state === 'walk' && w.y === 302 && w.dir === 1 && w.x >= 360 && w.x < 400);
      if (scout && g.skills.jumper === 1 && g.skills.turner === 1) g.assign(scout.id, 'turner');
      if (g.crystals.size) once(g, 'builder', 1, w => w.state === 'walk' && w.dir === 1 && w.y === 302 && w.x >= 414 && w.x <= 418);
      if (g.skills.builder === 0 && !g.lemmings.some(w => w.state === 'builder')) once(g, 'miner', 2, w => w.state === 'walk' && w.dir === 1 && w.y === 230 && w.x >= 290 && w.x <= 296);
      once(g, 'digger', 1, w => w.state === 'walk' && w.y === 252 && w.x >= 726 && w.x <= 734); },
  ],
  'wall-catch': [
    g => { const scout = g.lemmings[0];
      if (scout?.alive && scout.state === 'walk' && !scout.climber) { g.assign(0, 'climber'); g.assign(0, 'floater'); }
      once(g, 'builder', 1, w => w.id === 0 && w.state === 'walk' && w.dir === 1 && w.y === 250 && w.x >= 394 && w.x <= 398);
      once(g, 'jumper', 2, w => w.id === 0 && w.state === 'walk' && w.dir === 1 && w.y === 218);
      once(g, 'turner', 1, w => w.id === 0 && w.state === 'walk' && w.dir === 1 && w.y === 390 && w.x > 780);
      const next = leader(g, w => w.id > 0 && w.state === 'walk' && w.dir === 1 && w.y === 250 && w.x >= 330 && w.x < 380);
      if (next && g.skills.blocker === 1 && g.skills.builder === 0) g.assign(next.id, 'blocker');
      if (g.openGates.size) once(g, 'miner', 2, w => w.state === 'walk' && w.dir === 1 && w.y === 250 && w.x === 250);
      if (g.skills.miner === 1 && !g.lemmings.some(w => w.state === 'miner')) once(g, 'walker', 1, w => w.state === 'blocker'); },
    g => { const scout = g.lemmings[0];
      if (scout?.alive && scout.state === 'walk' && !scout.climber) { g.assign(0, 'climber'); g.assign(0, 'floater'); }
      once(g, 'builder', 1, w => w.id === 0 && w.state === 'walk' && w.dir === 1 && w.y === 250 && w.x >= 394 && w.x <= 398);
      once(g, 'jumper', 2, w => w.id === 0 && w.state === 'walk' && w.dir === 1 && w.y === 218);
      once(g, 'turner', 1, w => w.id === 0 && w.state === 'walk' && w.dir === 1 && w.y === 390 && w.x > 780);
      once(g, 'digger', 1, w => w.id > 0 && w.state === 'walk' && w.y === 250 && w.x >= 366 && w.x <= 372);
      once(g, 'walker', 1, w => w.state === 'digger' && w.y >= 340);
      if (g.openGates.size) once(g, 'basher', 1, w => w.state === 'walk' && w.dir === 1 && w.y >= 340 && w.x >= 360 && w.x < 400); },
  ],
  'deep-end': [
    g => { const scout = g.lemmings[0];
      if (scout?.alive && scout.state === 'walk' && !scout.swimmer) { g.assign(0, 'swimmer'); g.assign(0, 'floater'); }
      once(g, 'jumper', 2, w => w.id === 0 && w.state === 'walk' && w.dir === 1 && w.y === 210 && w.x === 250);
      once(g, 'turner', 1, w => w.id === 0 && w.state === 'walk' && w.dir === 1 && w.y === 370 && w.x > 770);
      if (g.openGates.size) once(g, 'miner', 1, w => w.id > 0 && w.state === 'walk' && w.dir === 1 && w.y === 210 && w.x >= 160 && w.x <= 166); },
    g => { once(g, 'basher', 1, w => w.state === 'walk' && w.dir === 1 && w.y === 210 && w.x >= 280 && w.x <= 286);
      once(g, 'blocker', 1, w => w.state === 'walk' && w.dir === 1 && w.y === 300 && w.x >= 336 && w.x <= 344);
      once(g, 'builder', 1, w => w.state === 'walk' && w.dir === -1 && w.y === 300 && w.x === 190);
      once(g, 'digger', 1, w => w.state === 'walk' && w.y === 270 && w.x >= 64 && w.x <= 68);
      once(g, 'walker', 1, w => w.state === 'digger' && w.y >= 360); },
  ],
  breach: [
    g => { const scout = g.lemmings[0];
      if (scout?.alive && scout.state === 'walk' && !scout.swimmer) g.assign(0, 'swimmer');
      once(g, 'jumper', 3, w => w.id === 0 && w.state === 'walk' && w.dir === 1 && w.y === 195 && w.x >= 262 && w.x <= 268);
      once(g, 'jumper', 2, w => w.id === 0 && w.state === 'swim' && w.dir === 1 && w.x >= 336 && w.x <= 340);
      once(g, 'turner', 1, w => w.id === 0 && w.state === 'walk' && w.dir === 1 && w.y === 255 && w.x > 408);
      once(g, 'builder', 1, w => w.id === 0 && w.state === 'walk' && w.dir === -1 && w.y === 255 && w.x <= 395);
      once(g, 'blocker', 1, w => w.id > 0 && w.state === 'walk' && w.dir === 1 && w.y === 195 && w.x >= 284 && w.x <= 290);
      if (g.skills.builder === 0 && !g.lemmings.some(w => w.state === 'builder')) once(g, 'walker', 1, w => w.state === 'blocker'); },
    g => { const scout = g.lemmings[0];
      if (scout?.alive && scout.state === 'walk' && !scout.swimmer) { g.assign(0, 'swimmer'); g.assign(0, 'floater'); g.assign(0, 'climber'); }
      once(g, 'turner', 1, w => w.id === 0 && w.state === 'walk' && w.dir === 1 && w.y === 255 && w.x > 408);
      once(g, 'builder', 1, w => w.id === 0 && w.state === 'walk' && w.dir === -1 && w.y === 255 && w.x <= 395);
      once(g, 'digger', 1, w => w.id > 0 && w.state === 'walk' && w.dir === 1 && w.y === 195 && w.x >= 281 && w.x <= 285);
      if (g.skills.builder === 0 && !g.lemmings.some(w => w.state === 'builder')) once(g, 'basher', 1, w => w.state === 'walk' && w.dir === 1 && w.y >= 223 && w.y <= 228 && w.x < 295); },    g => { const scout = g.lemmings[0];
      if (scout?.alive && scout.state === 'walk' && !scout.swimmer) g.assign(0, 'swimmer');
      once(g, 'jumper', 3, w => w.id === 0 && w.state === 'walk' && w.dir === 1 && w.y === 195 && w.x >= 262 && w.x <= 268);
      once(g, 'climber', 1, w => w.id === 0 && w.state === 'swim' && w.x > 380);
      once(g, 'turner', 1, w => w.id === 0 && w.state === 'walk' && w.dir === 1 && w.y === 255 && w.x > 408);
      once(g, 'builder', 1, w => w.id === 0 && w.state === 'walk' && w.dir === -1 && w.y === 255 && w.x <= 395);
      once(g, 'blocker', 1, w => w.id > 0 && w.state === 'walk' && w.dir === 1 && w.y === 195 && w.x >= 284 && w.x <= 290);
      if (g.skills.builder === 0 && !g.lemmings.some(w => w.state === 'builder')) once(g, 'miner', 1, w => w.state === 'walk' && w.dir === 1 && w.y === 195 && w.x >= 236 && w.x <= 242); },
  ],
  undertow: [
    g => { const scout = g.lemmings[0];
      if (scout?.alive && scout.state === 'walk' && !scout.swimmer) g.assign(0, 'swimmer');
      once(g, 'turner', 1, w => w.id === 0 && w.state === 'swim' && w.dir === -1);
      once(g, 'jumper', 2, w => w.id === 0 && w.state === 'swim' && w.dir === -1 && w.x >= 816);
      once(g, 'blocker', 1, w => w.id > 0 && w.state === 'walk' && w.dir === -1 && w.y === 150 && w.x >= 112 && w.x <= 118);
      once(g, 'digger', 1, w => w.state === 'walk' && w.y === 200 && w.x >= 677 && w.x <= 681);
      once(g, 'walker', 1, w => w.state === 'digger' && w.y >= 240); },
    g => { const scout = g.lemmings[0];
      if (scout?.alive && scout.state === 'walk' && !scout.swimmer) g.assign(0, 'swimmer');
      once(g, 'turner', 1, w => w.id === 0 && w.state === 'swim' && w.dir === -1);
      once(g, 'jumper', 2, w => w.id === 0 && w.state === 'swim' && w.dir === -1 && w.x >= 816);
      once(g, 'builder', 1, w => w.id > 0 && w.state === 'walk' && w.dir === -1 && w.y === 150 && w.x <= 106);
      once(g, 'miner', 1, w => w.state === 'walk' && w.dir === 1 && w.y === 200 && w.x >= 562 && w.x <= 566);
      if (g.skills.miner === 0 && !g.lemmings.some(w => w.state === 'miner'))
        once(g, 'basher', 1, w => w.state === 'walk' && w.dir === 1 && w.y >= 243 && w.y <= 245 && w.x >= 650); },
  ],
  doorway: [
    g => { const scout = g.lemmings[0];
      if (scout?.alive && scout.state === 'walk' && !scout.swimmer) g.assign(0, 'swimmer');
      once(g, 'turner', 1, w => w.id === 0 && w.state === 'walk' && w.dir === -1 && w.y === 270 && w.x <= 650);
      once(g, 'builder', 1, w => w.id === 0 && w.state === 'walk' && w.dir === 1 && w.y === 270 && w.x >= 650 && w.x <= 656);
      once(g, 'jumper', 2, w => w.id === 0 && w.state === 'swim' && w.dir === -1 && w.x >= 516 && w.x <= 524);
      once(g, 'blocker', 1, w => w.id > 0 && w.state === 'walk' && w.dir === 1 && w.y === 195 && w.x >= 284 && w.x <= 290);
      if (g.crystals.size) once(g, 'walker', 1, w => w.state === 'blocker'); },
    g => { const scout = g.lemmings[0];
      if (scout?.alive && scout.state === 'walk' && !scout.swimmer) g.assign(0, 'swimmer');
      once(g, 'climber', 1, w => w.id === 0 && w.state === 'swim' && w.dir === 1);
      once(g, 'turner', 1, w => w.id === 0 && w.state === 'walk' && w.dir === -1 && w.y === 270 && w.x <= 650);
      once(g, 'builder', 1, w => w.id === 0 && w.state === 'walk' && w.dir === 1 && w.y === 270 && w.x >= 650 && w.x <= 656);
      once(g, 'digger', 1, w => w.id > 0 && w.state === 'walk' && w.dir === 1 && w.y === 195 && w.x >= 281 && w.x <= 285);
      if (g.crystals.size && g.skills.builder === 0 && !g.lemmings.some(w => w.state === 'builder'))
        once(g, 'basher', 1, w => w.state === 'walk' && w.dir === 1 && w.y >= 223 && w.y <= 228 && w.x < 295); },
    g => { const scout = g.lemmings[0];
      if (scout?.alive && scout.state === 'walk' && !scout.swimmer) g.assign(0, 'swimmer');
      once(g, 'turner', 1, w => w.id === 0 && w.state === 'walk' && w.dir === -1 && w.y === 270 && w.x <= 650);
      once(g, 'builder', 1, w => w.id === 0 && w.state === 'walk' && w.dir === 1 && w.y === 270 && w.x >= 650 && w.x <= 656);
      once(g, 'jumper', 2, w => w.id === 0 && w.state === 'swim' && w.dir === -1 && w.x >= 516 && w.x <= 524);
      once(g, 'blocker', 1, w => w.id > 0 && w.state === 'walk' && w.dir === 1 && w.y === 195 && w.x >= 284 && w.x <= 290);
      if (g.crystals.size) once(g, 'miner', 1, w => w.state === 'walk' && w.dir === 1 && w.y === 195 && w.x >= 236 && w.x <= 242); },
  ],
  'moon-bounce': [
    g => { once(g, 'climber', 1, w => w.id === 0 && w.state === 'walk' && w.y === 280);
      once(g, 'builder', 1, w => w.id === 0 && w.state === 'walk' && w.dir === 1 && w.y === 280 && w.x >= 418 && w.x <= 422);
      once(g, 'jumper', 2, w => w.id === 0 && w.state === 'jump' && w.sprung > 0 && w.x > 540);
      once(g, 'blocker', 1, w => w.id > 0 && w.state === 'walk' && w.dir === 1 && w.y === 195 && w.x >= 284 && w.x <= 290);
      if (g.crystals.size) once(g, 'walker', 1, w => w.state === 'blocker'); },
    g => { const scout = g.lemmings[0];
      if (scout?.alive && scout.state === 'walk' && !scout.swimmer) g.assign(0, 'swimmer');
      once(g, 'turner', 1, w => w.id === 0 && w.state === 'walk' && w.dir === 1 && w.y === 280 && w.x >= 395);
      once(g, 'builder', 1, w => w.id === 0 && w.state === 'walk' && w.dir === 1 && w.y === 280 && w.x >= 418 && w.x <= 422);
      once(g, 'digger', 1, w => w.id > 0 && w.state === 'walk' && w.dir === 1 && w.y === 195 && w.x >= 281 && w.x <= 285);
      if (g.crystals.size && g.skills.builder === 0 && !g.lemmings.some(w => w.state === 'builder'))
        once(g, 'basher', 1, w => w.state === 'walk' && w.dir === 1 && w.y >= 223 && w.y <= 228 && w.x < 295); },
    g => { once(g, 'climber', 1, w => w.id === 0 && w.state === 'walk' && w.y === 280);
      once(g, 'builder', 1, w => w.id === 0 && w.state === 'walk' && w.dir === 1 && w.y === 280 && w.x >= 418 && w.x <= 422);
      once(g, 'jumper', 2, w => w.id === 0 && w.state === 'jump' && w.sprung > 0 && w.x > 540);
      once(g, 'blocker', 1, w => w.id > 0 && w.state === 'walk' && w.dir === 1 && w.y === 195 && w.x >= 284 && w.x <= 290);
      if (g.crystals.size) once(g, 'miner', 1, w => w.state === 'walk' && w.dir === 1 && w.y === 195 && w.x >= 236 && w.x <= 242); },
  ],

  'quick-feet': (() => {
    const stairs = (g, who) => {
      once(g, 'builder', 2, w => who(w) && w.state === 'walk' && w.dir === 1 && w.y === 250 && w.x >= 636 && w.x <= 639);
      once(g, 'builder', 1, w => who(w) && w.state === 'walk' && w.dir === 1 && w.y === 218 && w.x >= 776 && w.x <= 779); };
    const hold = g => { stairs(g, w => w.id === 0);
      once(g, 'blocker', 1, w => w.id > 0 && w.state === 'walk' && w.dir === 1 && w.y === 250 && w.x >= 618 && w.x <= 622);
      if (g.crystals.size && g.skills.builder === 0 && !g.lemmings.some(w => w.state === 'builder')) once(g, 'walker', 1, w => w.state === 'blocker'); };
    const jump = g => once(g, 'jumper', 1, w => w.state === 'walk' && w.dir === -1 && w.y === 250 && w.x >= 108 && w.x <= 110);
    return [
      g => { if (g.tick === 0) g.setReleaseRate(1);
        if (g.lemmings[0]?.alive && !g.lemmings[0].runner) g.assign(0, 'runner');
        stairs(g, w => w.id === 0);
        once(g, 'turner', 1, w => w.id === 1 && w.state === 'walk' && w.dir === 1 && w.y === 250 && w.x >= 200);
        jump(g);
        once(g, 'digger', 1, w => w.state === 'walk' && w.dir === 1 && w.y === 186 && w.x >= 1218 && w.x <= 1222); },
      g => { hold(g);
        once(g, 'climber', 1, w => w.state === 'walk' && w.dir === -1 && w.y === 250 && w.x <= 100);
        once(g, 'basher', 1, w => w.state === 'walk' && w.dir === -1 && w.y === 266 && w.x <= 1278); },
      g => { hold(g); jump(g);
        once(g, 'miner', 1, w => w.state === 'walk' && w.dir === 1 && w.y === 186 && w.x >= 1078 && w.x <= 1082); },
    ];
  })(),
  'against-the-tide': (() => {
    const scout = g => {
      if (g.lemmings[0]?.alive && !g.lemmings[0].swimmer) g.assign(0, 'swimmer');
      once(g, 'turner', 1, w => w.id === 0 && w.state === 'swim' && w.dir === 1);
      once(g, 'runner', 2, w => w.id === 0 && w.state === 'swim' && w.dir === -1); };
    const breach = g => once(g, 'jumper', 1, w => w.id === 0 && w.state === 'swim' && w.dir === -1 && w.x >= 120 && w.x <= 126);
    const stairs = g => { once(g, 'builder', 2, w => w.id === 1 && w.state === 'walk' && w.dir === 1 && w.y === 290 && w.x >= 416 && w.x <= 419);
      once(g, 'builder', 1, w => w.id === 1 && w.state === 'walk' && w.y < 290); };
    const built = g => g.skills.builder === 0 && !g.lemmings.some(w => w.state === 'builder');
    const stop = g => once(g, 'blocker', 1, w => w.id > 1 && w.state === 'walk' && w.dir === 1 && w.y === 195 && w.x >= 284 && w.x <= 290);
    return [
      g => { scout(g); breach(g); stairs(g); stop(g); if (built(g)) once(g, 'walker', 1, w => w.state === 'blocker'); },
      g => { scout(g); stairs(g);
        if (g.lemmings[0]?.alive && g.lemmings[0].state === 'swim' && g.lemmings[0].dir === -1 && g.lemmings[0].x < 200 && !g.lemmings[0].climber) g.assign(0, 'climber');
        once(g, 'digger', 1, w => w.id > 1 && w.state === 'walk' && w.dir === 1 && w.y === 195 && w.x >= 281 && w.x <= 285);
        if (built(g)) once(g, 'basher', 1, w => w.state === 'walk' && w.dir === 1 && w.y >= 223 && w.y <= 228 && w.x < 295); },
      g => { scout(g); breach(g); stairs(g); stop(g);
        if (built(g)) once(g, 'miner', 1, w => w.state === 'walk' && w.dir === 1 && w.y === 195 && w.x >= 236 && w.x <= 242); },
    ];
  })(),
};
