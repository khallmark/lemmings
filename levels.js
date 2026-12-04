// Skills in the order the campaign introduces them. The tray and hotkeys follow
// this order: keys 1–8 are the first eight, Shift+1–8 the second eight.
export const SKILLS = [
  { id: 'digger', name: 'Burrower', icon: '↓', help: 'Digs straight down through earth until it breaks into open space. Stops on steel.' },
  { id: 'basher', name: 'Smasher', icon: '⇥', help: 'Tunnels sideways until the way ahead is clear. Turns back at steel.' },
  { id: 'builder', name: 'Stacker', icon: '⌁', help: 'Lays 16 rising steps, 96 px across and 32 px up. Turns back if a step hits a wall or ceiling.' },
  { id: 'blocker', name: 'Stopper', icon: '↔', help: 'Stands still and turns every walker around. Stays until Walker frees it or its ground is dug away.' },
  { id: 'walker', name: 'Walker', icon: '↦', help: 'Cancels any job right away: frees a Stopper, or ends a shaft, tunnel, or stair at the length you want.' },
  { id: 'floater', name: 'Drifter', icon: '☂', help: 'Opens a parachute on long falls, so no fall is fatal. Can be assigned in midair. Wind pushes parachutes.' },
  { id: 'climber', name: 'Scaler', icon: '↟', help: 'Climbs any vertical wall, steel included. An overhang knocks it off.' },
  { id: 'turner', name: 'Turner', icon: '↶', help: 'Turns one walking gnome around.' },
  { id: 'miner', name: 'Tunneler', icon: '⤵', help: 'Digs a ramp down and forward, so the crowd walks down instead of falling.' },
  { id: 'jumper', name: 'Jumper', icon: '⤴', help: 'Leaps about 80 px forward from solid footing.' },
  { id: 'swimmer', name: 'Swimmer', icon: '≈', help: 'Swims through water. Does not protect against lava or long falls.' },
  { id: 'runner', name: 'Runner', icon: '»', help: 'Permanently doubles walking speed. Jobs and timers keep their normal speed.' },
  { id: 'bomber', name: 'Boomer', icon: '✹', help: 'Explodes after 3 seconds, clearing nearby earth. Steel survives.' },
  { id: 'platformer', name: 'Platformer', icon: '━', help: 'Lays a flat 96 px bridge. Fits under low ceilings where stairs cannot.' },
  { id: 'shield', name: 'Shield', icon: '◈', help: 'Protects from lava, furnaces, and saws for 6 seconds. Water and long falls are still dangerous.' },
  { id: 'stoner', name: 'Stoner', icon: '◆', help: 'Turns the gnome into a block of earth, even in midair. Counts as a loss.' },
];

// Start-screen copy for the one new thing each level teaches.
export const INTRODUCTIONS = {
  'skill:digger': { title: 'Burrower', icon: '↓', copy: 'Digs straight down. Everyone behind follows into the shaft, so choose a spot where the drop below is short.' },
  'skill:basher': { title: 'Smasher', icon: '⇥', copy: 'Cuts a tunnel sideways until it breaks through. Dig down, then across, to turn a corner.' },
  'element:steel': { title: 'Steel', icon: '▦', copy: 'Silver means stop. Nothing digs through steel, so look for the earth around it.' },
  'skill:builder': { title: 'Stacker', icon: '⌁', copy: 'Builds a staircase up and over. The crowd climbs it too, so start before the edge.' },
  'skill:blocker': { title: 'Stopper', icon: '↔', copy: 'Holds the line and turns everyone around. It stays put until you free it, so plan how to get it home.' },
  'skill:walker': { title: 'Walker', icon: '↦', copy: 'Stops any job right now. End a shaft at the right depth, or set a Stopper free.' },
  'element:water': { title: 'Water', icon: '≋', copy: 'Deep water. Nobody here can swim, so get over it.' },
  'skill:floater': { title: 'Drifter', icon: '☂', copy: 'A parachute for any fall. It costs one per gnome, while a good path helps the whole crowd.' },
  'element:wind': { title: 'Wind', icon: '≫', copy: 'The breeze catches parachutes, not walkers. Step off where it can carry you.' },
  'skill:climber': { title: 'Scaler', icon: '↟', copy: 'Climbs walls, even steel. Check what is on the other side.' },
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
    hint: 'The shelf ends at a deadly cliff. Dig before they reach it, where the ground below is close. A shaft over the thin end drops too far.',
    total: 10, need: 6, time: 180, spawn: [120, 110], exit: [870, 380],
    skills: { digger: 4 },
    terrain: [[30, 60, 20, 80], [30, 140, 400, 34], [430, 140, 230, 14],
      [30, 232, 380, 22], [410, 300, 130, 22], [30, 340, 14, 40], [30, 380, 900, 60]],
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
    hint: 'Only the brown windows in the steel deck can be dug. One window drops into a steel box. Read what lies below before you dig.',
    total: 10, need: 6, time: 180, spawn: [80, 120], exit: [880, 240],
    skills: { digger: 3, basher: 4 },
    terrain: [[110, 150, 50, 20], [300, 150, 50, 20], [520, 150, 50, 20],
      [30, 150, 80, 20, 2], [160, 150, 140, 20, 2], [350, 150, 170, 20, 2], [570, 150, 30, 20, 2],
      [30, 90, 14, 60, 2], [586, 90, 14, 60, 2],
      [280, 170, 8, 50, 2], [358, 170, 8, 50, 2], [280, 212, 86, 8, 2],
      [30, 240, 900, 30, 2], [30, 170, 14, 70, 2], [916, 170, 14, 70, 2],
      [440, 170, 30, 52, 2], [440, 222, 30, 18], [760, 170, 40, 70]],
  },
  {
    id: 'mind-the-gap', chapter: 1, introduces: { type: 'skill', id: 'builder' },
    name: 'Mind the Gap', theme: 'The broken crossing', difficulty: 'New skill',
    hint: 'Start a staircase a little before the edge; the crowd climbs it too. One stair meets the cliff face. Three stairs climb above it.',
    total: 10, need: 6, time: 180, spawn: [120, 260], exit: [800, 330],
    skills: { digger: 3, basher: 3, builder: 5 },
    terrain: [[30, 290, 370, 150], [30, 230, 14, 60],
      [480, 230, 450, 210], [530, 250, 370, 80, 0], [916, 190, 14, 40]],
  },
  {
    id: 'hold-the-line', chapter: 1, introduces: { type: 'skill', id: 'blocker' },
    name: 'Hold the Line', theme: 'The windward ledge', difficulty: 'New skill',
    hint: 'They are marching off the western cliff. A Stopper at the edge turns everyone east, but it can never leave. Then bridge the gap and find the way down to home.',
    total: 12, need: 7, time: 180, spawn: [330, 170], direction: -1, exit: [885, 300],
    skills: { digger: 3, basher: 3, builder: 5, blocker: 3 },
    terrain: [[60, 200, 460, 40], [700, 210, 230, 230], [800, 180, 40, 30],
      [850, 250, 66, 50, 0], [916, 170, 14, 40]],
  },  {
    id: 'stop-digging', chapter: 1, introduces: { type: 'skill', id: 'walker' },
    name: 'Stop Digging!', theme: 'The root cellar', difficulty: 'New skill',
    hint: 'A shaft here keeps going into the void. Cancel it with Walker at the cave floor so the crowd can walk into the cave. The long way round costs a lookout at the cliff.',
    total: 10, need: 6, time: 180, spawn: [340, 110], direction: -1, exit: [880, 230],
    skills: { digger: 3, basher: 3, builder: 3, blocker: 3, walker: 3 },
    terrain: [[60, 140, 360, 160], [250, 200, 170, 30, 0], [256, 140, 164, 10, 2],
      [420, 190, 60, 10, 2], [480, 150, 280, 50, 2], [700, 110, 30, 40],
      [420, 230, 510, 20], [916, 170, 14, 60]],
  },  {
    id: 'moonpool', chapter: 1, introduces: { type: 'element', id: 'water' },
    name: 'The Moonpool', theme: 'Tidal hollow', difficulty: 'New element',
    hint: 'Nobody can swim. They are heading for the western pool, and home is in a cave beyond the lake. Turn them and step across the rock spine, or dig down early and tunnel beneath the lake bed.',
    total: 10, need: 6, time: 180, spawn: [220, 230], direction: -1, exit: [860, 358],
    skills: { digger: 3, basher: 3, builder: 4, blocker: 3, walker: 3 },
    terrain: [[90, 260, 290, 180], [30, 400, 60, 40], [380, 340, 550, 100], [460, 240, 100, 100],
      [650, 270, 280, 70], [740, 330, 170, 28, 0], [916, 210, 14, 60]],
    water: [[30, 300, 60, 100], [380, 300, 270, 40]],
  },
  {
    id: 'dandelion-descent', chapter: 1, introduces: { type: 'skill', id: 'floater' },
    name: 'Dandelion Descent', theme: 'The tall cascade', difficulty: 'New skill',
    hint: 'Every edge here is too high. Drifters float the leaders off the western cliff. Or hold the crowd with a lookout and dig down the cascade, then free the lookout with Walker and give it a parachute.',
    total: 10, need: 6, time: 240, width: 1400, height: 560, spawn: [330, 90], direction: -1, exit: [1335, 390],
    skills: { digger: 4, basher: 3, builder: 3, blocker: 3, walker: 3, floater: 10 },
    terrain: [[120, 120, 420, 40], [160, 210, 360, 40], [506, 170, 14, 40],
      [200, 300, 900, 40], [200, 260, 14, 40],
      [30, 390, 1360, 170], [30, 330, 14, 60], [1160, 390, 80, 60, 0], [1270, 356, 20, 34], [1386, 330, 14, 60]],
    water: [[1160, 400, 80, 50]],
  },  {
    id: 'catch-the-breeze', chapter: 2, introduces: { type: 'element', id: 'wind' },
    name: 'Catch the Breeze', theme: 'Cloudseed cliffs', difficulty: 'New element',
    hint: 'The westward wind carries open parachutes across the abyss. Or hold the edge, dig down through the cliff, and build across lower down.',
    total: 10, need: 7, time: 180, spawn: [820, 100], direction: -1, exit: [220, 330],
    skills: { digger: 3, basher: 2, builder: 2, blocker: 2, walker: 3, floater: 11 },
    terrain: [[700, 130, 230, 310], [916, 70, 14, 60], [720, 200, 180, 20, 0],
      [680, 302, 20, 10], [150, 330, 420, 110], [150, 270, 14, 60], [520, 276, 80, 54]],
    wind: [[250, 100, 450, 300, -1]],
  },
  {
    id: 'ironroot-ridge', chapter: 2, introduces: { type: 'skill', id: 'climber' },
    name: 'Ironroot Ridge', theme: 'The steel ridge', difficulty: 'New skill',
    hint: 'The steel wall cannot be dug. Scalers go straight up it. Or stair onto the shelf and then over the top, after digging a gentler way down from the perch.',
    total: 10, need: 6, time: 210, spawn: [120, 60], exit: [880, 220],
    skills: { digger: 2, basher: 3, builder: 3, blocker: 2, walker: 2, floater: 9, climber: 9 },
    terrain: [[60, 90, 200, 90], [60, 30, 14, 60, 2], [30, 220, 900, 220], [30, 160, 14, 60, 2],
      [410, 190, 95, 10], [520, 160, 20, 60, 2], [700, 190, 30, 30], [916, 160, 14, 60, 2]],
  },
];
