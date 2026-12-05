// All poses face right. Heights and anchors are world pixels, relative to the feet.
const images = new Map();
for (const name of ('walker walk-pass runner run-pass jumper trip flail land cheer climber floater pack '
  + 'digger digger-up basher basher-up miner miner-up builder builder-up blocker platformer '
  + 'swimmer swim-reach turner bomber shield stoner rope goggles cap boot crystal spring saw windsock').split(' ')) {
  const img = new Image();
  img.onload = () => images.set(name, img);
  img.src = new URL(`./art/skills/${name}.webp`, import.meta.url);
}

export function stamp(c, name, x, feet, height, anchor = .5) {
  const image = images.get(name);
  if (!image) return false;
  const width = height * image.width / image.height;
  c.drawImage(image, x - width * anchor, feet - height, width, height);
  return true;
}

const POSE_RATE = .8;

export function actor(c, w, tick, motion, landing, turning) {
  const phase = tick * POSE_RATE + w.id * 3;
  const stride = motion ? Math.sin(phase / (w.runner ? 1.65 : 3)) : 0;
  const beat = motion ? Math.sin(phase / 5) : 0;
  let pose = 'walker', height = 39, anchor = .5, rise = 0, lean = 0;
  const deployed = w.state === 'fall' && w.floater && w.fall > 20;
  switch (w.state) {
    case 'walk':
      if (landing > 0) {
        pose = 'land'; height = 28 + 5 * (1 - landing / 6);
      } else if (turning) {
        pose = 'turner'; lean = -.08; // The pointing sprite faces left in the source.
      } else {
        pose = w.runner ? (stride < 0 ? 'run-pass' : 'runner') : (stride < 0 ? 'walk-pass' : 'walker');
        rise = Math.abs(stride) * (w.runner ? 3 : 1.3);
      }
      break;
    case 'fall':
      if (deployed) {
        pose = 'floater'; height = 68; lean = beat * .095;
        if (motion) height -= Math.max(0, 28 - w.fall) * 1.6;
      } else {
        pose = w.fall < 14 || (motion && Math.floor(w.fall * POSE_RATE / 16) % 3 === 0) ? 'trip' : 'flail';
        // One frantic somersault on a long drop; rotate about the belly, not the boots.
        lean = motion ? .19 * beat + 2 * Math.PI * Math.min(1, Math.max(0, (w.fall - 49) * POSE_RATE / 45)) : 0;
      }
      break;
    case 'jump': pose = 'jumper'; lean = motion ? w.vy * .065 : 0; break;
    case 'climb': pose = 'climber'; lean = stride * .08; rise = Math.abs(stride) * 2; break;
    case 'swim': pose = stride < 0 ? 'swim-reach' : 'swimmer'; height = 25; rise = -8 + beat * 1.4; lean = beat * .05; break;
    case 'blocker': pose = 'blocker'; height = 39 + beat * .6; break;
    case 'platformer': pose = 'platformer'; height = 33; anchor = .32; lean = beat * .07; break;
    case 'builder': case 'digger': case 'miner': case 'basher': {
      const hold = w.state === 'builder' ? 3 : 2;
      const windup = motion && Math.floor(w.actionTick * POSE_RATE / hold) % 2 === 1;
      pose = w.state + (windup ? '-up' : ''); height = windup ? 41 : 35;
      anchor = windup ? .5 : { digger: .48, basher: .32, builder: .32, miner: .4 }[w.state];
      break;
    }
  }
  c.save();
  c.translate(0, -18 - rise); c.rotate(lean); c.translate(0, 18);
  if (pose === 'turner') c.scale(-1, 1);
  const drawn = stamp(c, pose, 0, 0, height, anchor);
  if (w.climber && pose !== 'climber') stamp(c, 'rope', -4, -7, 10);
  if (w.swimmer && w.state !== 'swim') stamp(c, 'goggles', 4, -height * .53, 4.5);
  c.restore();
  if (w.floater && !deployed) stamp(c, 'pack', -7, -10 - rise, 14);
  if (w.bomb) stamp(c, 'bomber', -8, -15 - rise, 15);
  if (w.shield) stamp(c, 'shield', 7, -5 - rise, 20);
  return drawn;
}
