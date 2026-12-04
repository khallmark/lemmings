// Skills in the order the campaign introduces them. The tray and hotkeys follow
// this order: keys 1–8 are the first eight, Shift+1–8 the second eight.
export const SKILLS = [
  { id: 'digger', name: 'Burrower', icon: '↓', help: 'Digs straight down through earth until it breaks into open space. Stops on steel.', pace: 'Pace: under half walking speed.' },
  { id: 'basher', name: 'Smasher', icon: '⇥', help: 'Tunnels sideways until the way ahead is clear. Turns back at steel.', pace: 'Pace: a quarter of walking speed, the slowest job.' },
  { id: 'builder', name: 'Stacker', icon: '⌁', help: 'Lays 16 rising steps, 96 px across and 32 px up. Turns back if a step hits a wall or ceiling.', pace: 'Pace: a third of walking speed. A full stair takes almost 10 s.' },
  { id: 'blocker', name: 'Stopper', icon: '↔', help: 'Stands still and turns every walker around. Stays until Walker frees it, its ground is dug away, or it is given a Burrower.', pace: 'Pace: instant, and permanent until freed.' },
  { id: 'walker', name: 'Walker', icon: '↦', help: 'Cancels any job right away: frees a Stopper, or ends a shaft, tunnel, or stair at the length you want.', pace: 'Pace: instant.' },
  { id: 'floater', name: 'Drifter', icon: '☂', help: 'Opens a parachute on long falls, so no fall is fatal. Can be assigned in midair. Wind pushes parachutes.', pace: 'Pace: falls at a quarter of the usual speed.' },
  { id: 'climber', name: 'Scaler', icon: '↟', help: 'Climbs any vertical wall, steel included. An overhang knocks it off.', pace: 'Pace: climbs at a third of walking speed.' },
  { id: 'turner', name: 'Turner', icon: '↶', help: 'Turns one walking gnome around.', pace: 'Pace: instant.' },
  { id: 'miner', name: 'Tunneler', icon: '⤵', help: 'Digs a ramp down and forward, so the crowd walks down instead of falling.', pace: 'Pace: two fifths of walking speed.' },
  { id: 'jumper', name: 'Jumper', icon: '⤴', help: 'Leaps about 80 px forward from solid footing.', pace: 'Pace: twice walking speed in the air.' },
  { id: 'swimmer', name: 'Swimmer', icon: '≈', help: 'Swims through water. Does not protect against lava or long falls.', pace: 'Pace: swims at half walking speed.' },
  { id: 'runner', name: 'Runner', icon: '»', help: 'Permanently doubles walking, climbing, and swimming speed. Jobs and timers keep their normal pace.', pace: 'Pace: twice as fast walking, climbing, and swimming.' },
  { id: 'bomber', name: 'Boomer', icon: '✹', help: 'Explodes after 3 seconds, clearing nearby earth. Steel survives.', pace: 'Pace: a 3 s fuse.' },
  { id: 'platformer', name: 'Platformer', icon: '━', help: 'Lays a flat 96 px bridge. Fits under low ceilings where stairs cannot.', pace: 'Pace: three fifths of walking speed.' },
  { id: 'shield', name: 'Shield', icon: '◈', help: 'Protects from lava, furnaces, and saws for 6 seconds. Water and long falls are still dangerous.', pace: 'Pace: lasts 6 s.' },
  { id: 'stoner', name: 'Stoner', icon: '◆', help: 'Turns the gnome into a block of earth, even in midair. Counts as a loss.', pace: 'Pace: instant.' },
];

// Start-screen copy for the one new thing each level teaches.
export const INTRODUCTIONS = {
  'skill:digger': { title: 'Burrower', icon: '↓', copy: 'Digs straight down. Everyone behind follows into the shaft, so choose a spot where the drop below is short.' },
  'skill:basher': { title: 'Smasher', icon: '⇥', copy: 'Cuts a tunnel sideways until it breaks through. Dig down, then across, to turn a corner.' },
  'element:steel': { title: 'Steel', icon: '▦', copy: 'Silver means stop. Nothing digs through steel, so look for the earth around it.' },
  'skill:builder': { title: 'Stacker', icon: '⌁', copy: 'Builds a staircase up and over. Stacking is slower than walking, so the crowd catches up and walks off the unfinished end. Start where a fall is safe.' },
  'skill:blocker': { title: 'Stopper', icon: '↔', copy: 'Holds the line and turns everyone around. It faces the crowd it holds. Give it a Burrower to free it: it digs itself out, or on steel just steps off and follows the crowd.' },
  'skill:walker': { title: 'Walker', icon: '↦', copy: 'Stops any job right now. End a shaft at the right depth, or set a Stopper free.' },
  'element:water': { title: 'Water', icon: '≋', copy: 'Deep water. Nobody here can swim, so get over it.' },
  'skill:floater': { title: 'Drifter', icon: '☂', copy: 'A parachute for any fall. It costs one per gnome, while a good path helps the whole crowd.' },
  'element:wind': { title: 'Wind', icon: '≫', copy: 'The breeze catches parachutes, not walkers. Step off where it can carry you.' },
  'skill:climber': { title: 'Scaler', icon: '↟', copy: 'Climbs walls, even steel. Check what is on the other side.' },
  'element:elevators': { title: 'Elevators', icon: '⇕', copy: 'A platform that waits, rides up, waits, and rides down. Whoever stands on it when it leaves rides along, standing still. Everyone else waits for the next trip.' },
  'combo:climber+floater': { title: 'Scaler + Drifter', icon: '↟☂', copy: 'An athlete climbs anything and survives every drop behind it. Two skills per gnome, so spend them wisely.' },
  'element:crystals': { title: 'Crystals', icon: '◆', copy: 'Home is locked. Find the crystals first. They are rarely on the way.' },
  'skill:turner': { title: 'Turner', icon: '↶', copy: 'About face! Send one gnome the other way while the crowd keeps going.' },
  'skill:miner': { title: 'Tunneler', icon: '⤵', copy: 'Digs a ramp down and forward. It is the gentle way down a mountain.' },
  'element:gates': { title: 'Switches & gates', icon: '⊓', copy: 'Step on the switch and the matching gate opens for good. One gnome can open the way for everyone.' },
  'combo:builder+turner': { title: 'Zig-zag stairs', icon: '⌁↶', copy: 'A stair that hits a wall turns back. Build again the other way and a narrow shaft becomes a staircase.' },
};

// Chapters set how forgiving their levels are. Each skill's inventory is the
// most any documented route uses plus skillMargin; the rescue target is
// rescueShare of the best documented rescue, rounded.
export const CHAPTERS = [
  { number: 1, name: 'Mosslight Hollow', skillMargin: 2, rescueShare: 0.6 },
  { number: 2, name: 'Cloudseed Cliffs', skillMargin: 1, rescueShare: 0.7 },
];

// Rectangles are [x, y, width, height, material]. Material 2 is indestructible steel;
// material 0 carves a cave out of what came before.
// Each level has a stable id: records and replays are keyed by it, not by position.
export const LEVELS = [
  {
    id: 'way-is-down', chapter: 1, introduces: { type: 'skill', id: 'digger' },
    name: 'The Way Is Down', theme: 'Mosslight hollow', difficulty: 'New skill',
    hint: 'The shelf ends at a deadly cliff. Dig before they reach it, where the ground below is close. Two spots work; the middle of the thin end drops too far.',
    total: 10, need: 6, time: 180, spawn: [120, 110], exit: [870, 380],
    skills: { digger: 3 },
    terrain: [[30, 60, 20, 80], [30, 140, 400, 34], [430, 140, 230, 14],
      [30, 232, 380, 22], [30, 200, 14, 32], [410, 300, 130, 22], [520, 240, 120, 20], [626, 200, 14, 40],
      [30, 340, 14, 40], [30, 380, 900, 60]],
  },  {
    id: 'knock-knock', chapter: 1, introduces: { type: 'skill', id: 'basher' },
    name: 'Knock Knock', theme: 'The buried parlour', difficulty: 'New skill',
    hint: 'Home is sealed under the meadow. A Smasher clears the knoll, or opens the gallery below it. Combine a shaft and a tunnel to turn the corner.',
    total: 10, need: 6, time: 180, spawn: [110, 170], exit: [790, 300],
    skills: { digger: 3, basher: 3 },
    terrain: [[30, 200, 870, 60], [30, 140, 14, 60], [886, 140, 14, 60], [420, 140, 110, 60],
      [270, 300, 630, 30], [262, 260, 10, 70], [630, 260, 60, 40], [880, 260, 20, 40]],
  },  {
    id: 'silver-seams', chapter: 1, introduces: { type: 'element', id: 'steel' },
    name: 'Silver Seams', theme: 'The plated deck', difficulty: 'New element',
    hint: 'Only the brown windows in the steel deck can be dug. One drops into a steel box; another into an earth pillar standing on steel. Read what lies below before you dig.',
    total: 10, need: 6, time: 180, spawn: [80, 120], exit: [880, 240],
    skills: { digger: 3, basher: 4 },
    terrain: [[110, 150, 50, 20], [300, 150, 50, 20], [520, 150, 50, 20],
      [30, 150, 80, 20, 2], [160, 150, 140, 20, 2], [350, 150, 170, 20, 2], [570, 150, 30, 20, 2],
      [30, 90, 14, 60, 2], [586, 90, 14, 60, 2],
      [280, 170, 8, 50, 2], [358, 170, 8, 50, 2], [280, 212, 86, 8, 2],
      [30, 240, 900, 30, 2], [30, 170, 14, 70, 2], [916, 170, 14, 70, 2],
      [440, 170, 30, 52, 2], [440, 222, 30, 18], [520, 170, 50, 40], [500, 210, 90, 10, 2], [760, 170, 40, 70]],
  },
  {
    id: 'mind-the-gap', chapter: 1, introduces: { type: 'skill', id: 'builder' },
    name: 'Mind the Gap', theme: 'The sunken basin', difficulty: 'New skill',
    hint: 'Stackers are slow, so the crowd catches up and walks off the unfinished end. Here the basin catches them. Stair over the rim and smash the hill, or burrow into the gallery and stair onto the ledge.',
    total: 10, need: 6, time: 180, spawn: [120, 260], exit: [860, 354],
    skills: { digger: 3, basher: 3, builder: 3 },
    terrain: [[30, 230, 14, 160], [44, 290, 286, 40], [330, 266, 330, 64], [600, 206, 60, 60],
      [30, 380, 900, 60], [660, 354, 256, 26], [916, 230, 14, 150]],
  },
  {
    id: 'hold-the-line', chapter: 1, introduces: { type: 'skill', id: 'blocker' },
    name: 'Hold the Line', theme: 'The windward ledge', difficulty: 'New skill',
    hint: 'They are marching off the western cliff, and the only earth to dig is behind them. Turn them with a Stopper. A Stopper given a Burrower on steel simply steps off and follows the crowd.',
    total: 12, need: 7, time: 180, spawn: [330, 170], direction: -1, exit: [690, 290],
    skills: { digger: 4, basher: 3, builder: 3, blocker: 3 },
    terrain: [[44, 200, 356, 40, 2], [400, 200, 80, 40], [480, 200, 40, 40, 2], [506, 170, 14, 30, 2],
      [380, 290, 374, 30], [380, 240, 14, 50], [600, 264, 50, 26], [740, 230, 14, 60]],
  },  {
    id: 'stop-digging', chapter: 1, introduces: { type: 'skill', id: 'walker' },
    name: 'Stop Digging!', theme: 'The root cellar', difficulty: 'New skill',
    hint: 'A shaft here keeps going into the void. Cancel it with Walker at the cave floor, then open the cave mouth. Or stair over the gap from the steel deck while a Stopper holds the crowd back, and free it with Walker.',
    total: 10, need: 6, time: 180, spawn: [340, 110], direction: -1, exit: [880, 230],
    skills: { digger: 3, basher: 3, builder: 3, blocker: 3, walker: 3 },
    terrain: [[60, 140, 360, 160], [250, 200, 170, 30, 0], [400, 200, 20, 30], [256, 140, 164, 10, 2],
      [60, 110, 14, 30], [420, 190, 60, 10, 2], [480, 150, 280, 50, 2],
      [420, 230, 510, 20], [916, 170, 14, 60]],
  },  {
    id: 'moonpool', chapter: 1, introduces: { type: 'element', id: 'water' },
    name: 'The Moonpool', theme: 'Tidal hollow', difficulty: 'New element',
    hint: 'Nobody can swim, and the crowd will catch a slow Stacker and walk off its unfinished end into the pool. Hold them back while the stair reaches the rock, or dig down and tunnel beneath the lake bed.',
    total: 10, need: 6, time: 180, spawn: [220, 230], exit: [885, 358],
    skills: { digger: 3, basher: 3, builder: 3, blocker: 3, walker: 3 },
    terrain: [[90, 260, 290, 180], [90, 200, 14, 60], [380, 340, 550, 100], [460, 240, 190, 100],
      [650, 270, 280, 70], [740, 330, 170, 28, 0], [870, 270, 40, 60, 0], [916, 210, 14, 60]],
    water: [[380, 300, 80, 40]],
  },
  {
    id: 'dandelion-descent', chapter: 1, introduces: { type: 'skill', id: 'floater' },
    name: 'Dandelion Descent', theme: 'The tall cascade', difficulty: 'New skill',
    hint: 'The shelf ends in a fall nobody survives. Drifters float the leaders down, one parachute each. Or hold the edge and burrow down the earth column. It digs slowly, so stop the shaft until everyone is inside, then dig on, and give the lookout a parachute to follow.',
    total: 10, need: 6, time: 240, spawn: [350, 70], exit: [870, 374],
    skills: { digger: 4, basher: 3, builder: 3, blocker: 3, walker: 5, floater: 10 },
    terrain: [[100, 100, 400, 30], [100, 60, 14, 40], [100, 130, 150, 270], [30, 400, 900, 40],
      [780, 374, 150, 26], [916, 320, 14, 54]],
  },  {
    id: 'catch-the-breeze', chapter: 2, introduces: { type: 'element', id: 'wind' },
    name: 'Catch the Breeze', theme: 'Cloudseed cliffs', difficulty: 'New element',
    hint: 'The westward wind carries open parachutes across the abyss, one gnome per parachute. Or hold the edge, dig down through the cliff in steps, and build across lower down.',
    total: 10, need: 7, time: 180, spawn: [820, 100], direction: -1, exit: [220, 330],
    skills: { digger: 3, basher: 2, builder: 2, blocker: 2, walker: 3, floater: 8 },
    terrain: [[700, 130, 230, 310], [916, 70, 14, 60], [720, 200, 180, 20, 0],
      [680, 302, 20, 10], [150, 330, 420, 110], [150, 270, 14, 60], [520, 276, 80, 54]],
    wind: [[250, 100, 450, 300, -1]],
  },
  {
    id: 'ironroot-ridge', chapter: 2, introduces: { type: 'skill', id: 'climber' },
    name: 'Ironroot Ridge', theme: 'The steel ridge', difficulty: 'New skill',
    hint: 'Hold the cliff, then dig down through the earth window and tunnel out of the perch. Scalers go straight up the steel wall. Or hold the crowd at its foot while two stairs climb it, and bring every lookout home.',
    total: 10, need: 7, time: 300, spawn: [250, 60], exit: [880, 220],
    skills: { digger: 2, basher: 3, builder: 3, blocker: 3, walker: 4, floater: 2, climber: 8 },
    terrain: [[60, 110, 270, 70], [60, 90, 40, 20, 2], [100, 90, 80, 20], [180, 90, 150, 20, 2], [60, 30, 14, 60, 2],
      [30, 220, 900, 220], [30, 160, 14, 60, 2],
      [410, 190, 95, 10], [520, 160, 20, 60, 2], [700, 190, 30, 30], [916, 160, 14, 60, 2]],
  },
  {
    id: 'going-up', chapter: 2, introduces: { type: 'element', id: 'elevators' },
    name: 'Going Up', theme: 'The ridge elevator', difficulty: 'New element',
    hint: 'Drop into the elevator pit and wait: it carries whoever is aboard up to the ridge. Up there, anyone who wanders back into the empty shaft falls. Tunnel under the steel wall, or hold the crowd in the valley while one gnome rides up alone and stairs over it.',
    total: 10, need: 7, time: 240, height: 520, spawn: [100, 370], exit: [860, 190],
    // Drifters and Scalers carry one gnome each and have no job here; they rest this level.
    skills: { digger: 2, basher: 3, builder: 3, blocker: 2, walker: 2, floater: 1, climber: 1 }, rests: ['floater', 'climber'],
    terrain: [[30, 400, 400, 120], [30, 340, 14, 60], [430, 480, 50, 40], [480, 160, 220, 360],
      [416, 100, 14, 60], [700, 120, 20, 40, 2], [700, 190, 230, 330], [740, 164, 20, 26], [916, 130, 14, 60]],
    elevators: [{ x: 430, width: 50, top: 160, bottom: 480, dwell: 90, phase: 0 }],
  },
];
