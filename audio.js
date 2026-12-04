// Original procedural score and effects: everything is synthesized live, nothing is downloaded.
import { WIDTH } from './engine.js';

const mtof = midi => 440 * 2 ** ((midi - 69) / 12);
const QUALITIES = { '': [0, 4, 7], m: [0, 3, 7], dom: [0, 4, 7, 10], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], sus: [0, 5, 7] };
const fold = (midi, low) => low + (((midi - low) % 12) + 12) % 12;

// A line is space-separated steps: a number plays that many semitones above the key, "-" holds, "." rests.
function line(text) {
  const tokens = text.split(/\s+/).filter(token => token && token !== '|');
  return tokens.map((token, i) => {
    if (token === '-' || token === '.') return null;
    let length = 1;
    while (tokens[i + length] === '-') length++;
    return { note: Number(token), length };
  });
}
const chords = list => list.split(' ').map(chord => {
  const [, root, quality] = chord.match(/^(-?\d+)(.*)$/);
  return { root: Number(root), intervals: QUALITIES[quality] };
});
const lane = text => [...text].map(c => ({ x: 1, X: 1.3, g: .35, o: 'open' })[c] || 0);
const drums = ({ k = '', s = '', h = '' }) => ({ k: lane(k), s: lane(s), h: lane(h) });

const INSTRUMENTS = {
  flute: { wave: 'triangle', vol: .09, attack: .05, sustain: .8, release: .2, cutoff: 2300, vibrato: 5.2, depth: 14, send: .4, echo: .22 },
  musicBox: { fm: 3.5, index: 2.2, vol: .055, decay: .5, send: .45, echo: .2 },
  harp: { wave: 'triangle', vol: .05, attack: .003, sustain: 0, decay: .25, release: .2, cutoff: 2600, filterEnv: 1800, send: .35 },
  softPad: { wave: 'sawtooth', voices: 3, spread: 11, vol: .014, attack: .6, sustain: .9, release: 1.1, cutoff: 700, send: .6 },
  upright: { wave: 'triangle', vol: .14, attack: .004, sustain: .2, decay: .2, release: .1, cutoff: 900, filterEnv: 600, send: .05 },
  rhodes: { fm: 1, index: 1.4, vol: .045, decay: .9, send: .35, echo: .12 },
  dreamLead: { wave: 'square', voices: 2, spread: 7, vol: .04, attack: .02, sustain: .7, release: .3, cutoff: 1500, filterEnv: 1400, q: 3, vibrato: 4.8, depth: 12, glide: .05, send: .4, echo: .38 },
  subBass: { wave: 'sine', vol: .26, attack: .006, sustain: .7, decay: .3, release: .12, cutoff: 600, send: 0, sub: true },
  airPad: { wave: 'triangle', voices: 3, spread: 14, vol: .02, attack: .9, sustain: 1, release: 1.4, cutoff: 1400, send: .7 },
  brass: { wave: 'sawtooth', voices: 3, spread: 8, vol: .032, attack: .03, sustain: .75, release: .16, cutoff: 700, filterEnv: 2600, swell: .08, decay: .35, q: 2, vibrato: 5.5, depth: 6, send: .3, echo: .08 },
  piccolo: { wave: 'triangle', vol: .055, attack: .015, sustain: .7, release: .1, cutoff: 5000, vibrato: 6, depth: 10, send: .3, echo: .15 },
  tuba: { wave: 'sawtooth', vol: .09, attack: .015, sustain: .6, decay: .2, release: .1, cutoff: 420, filterEnv: 500, q: 2, send: .05, sub: true },
  stabs: { wave: 'sawtooth', voices: 2, spread: 10, vol: .022, attack: .01, sustain: 0, decay: .12, release: .1, cutoff: 900, filterEnv: 2400, q: 2, send: .25 },
  synthLead: { wave: 'sawtooth', voices: 3, spread: 15, vol: .027, attack: .025, sustain: .8, release: .35, cutoff: 1300, filterEnv: 1700, q: 3, vibrato: 5, depth: 16, glide: .07, send: .5, echo: .42 },
  glassArp: { wave: 'square', vol: .026, attack: .002, sustain: 0, decay: .11, release: .08, cutoff: 1600, filterEnv: 3500, q: 6, send: .35, echo: .3, sweep: true },
  wideStrings: { wave: 'sawtooth', voices: 4, spread: 16, vol: .012, attack: .35, sustain: .95, release: 1.2, cutoff: 1500, send: .7, sweep: true },
  driveBass: { wave: 'sawtooth', voices: 2, spread: 6, vol: .075, attack: .004, sustain: .35, decay: .12, release: .06, cutoff: 260, filterEnv: 900, q: 6, send: 0, sub: true },
  chip: { wave: 'square', vol: .045, attack: .002, sustain: .6, release: .05, cutoff: 9000, vibrato: 7, depth: 22, vibratoDelay: .14, send: .2, echo: .25 },
  chipEcho: { wave: 'square', vol: .022, attack: .002, sustain: .5, release: .04, cutoff: 6000, send: .2 },
  chipArp: { wave: 'square', vol: .022, attack: .001, sustain: .4, decay: .05, release: .03, cutoff: 7000, send: .15, echo: .2 },
  chipBass: { wave: 'triangle', vol: .24, attack: .002, sustain: .8, release: .03, cutoff: 3000, send: 0 },
};

export const TRACKS = [
  { name: 'Mosslight waltz', root: 60, bpm: 132, meter: 12, swing: 0, lead: 'flute', harmony: 'musicBox', pad: 'softPad', bass: 'upright', comp: 'harp', arp: 'musicBox', arpOctave: 12,
    chords: { A: chords('0 9m 2m 7 0 4m 5 7'), B: chords('5 7 4m 9m 2m 7 0 7') },
    melody: {
      A: line('7 - - 4 7 12 | 9 - - 12 - 9 | 5 - 9 - 14 12 | 11 - - - 7 . | 4 - 7 12 - 16 | 14 - 11 - 7 - | 9 - 12 - 17 16 | 14 - - - . .'),
      B: line('12 - 9 - 5 - | 14 - 11 - 7 - | 16 - 14 12 11 12 | 9 - - - 12 - | 17 - 14 - 9 - | 11 12 14 - 19 - | 16 - 12 - 7 - | 11 - 14 - 17 .'),
    },
    bassLine: line('0 - - - . . . . 7 - . .'), compHits: line('. . . . 0 - . . 0 - . .'),
    drums: { light: drums({ k: 'x...........', h: '....g...g...' }), full: drums({ k: 'x.....g.....', s: '....g...x..g', h: 'x.g.x.g.x.g.' }) } },
  { name: 'Tidal lanterns', root: 62, bpm: 92, meter: 16, swing: .2, lead: 'dreamLead', harmony: 'rhodes', pad: 'airPad', bass: 'subBass', comp: 'rhodes', arp: 'rhodes', arpOctave: 12,
    chords: { A: chords('0m7 5dom 0m7 5dom 8M7 10 7m7 7dom'), B: chords('8M7 10 7m7 0m7 5m7 10dom 3M7 7dom') },
    melody: {
      A: line('0 - - 3 5 - 7 - | 9 - 10 9 7 - . . | 12 - 10 - 9 7 5 - | 7 - - - . . 5 7 | 9 - - 10 9 - 5 - | 10 - 9 7 5 - 2 - | 7 - - - 12 - 10 - | 7 - - - . . . .'),
      B: line('12 - 15 - 19 - 17 15 | 14 - - 12 10 - . . | 12 - 14 - 15 - 19 - | 17 - - - 15 - 12 - | 15 - 14 12 - 10 8 - | 10 - 12 14 - 17 - . | 15 - 14 - 10 - 7 - | 11 - - - 9 - 7 -'),
    },
    bassLine: line('0 - - . . . 0 . . . 7 . 10 . 12 .'), compHits: line('. . . . . . 0 - . . . . . . 0 -'),
    drums: { light: drums({ k: 'x.........x.....', s: '............g...', h: '..g...g...g...g.' }), full: drums({ k: 'x......x..x.....', s: '....x.......x..g', h: 'x.g.x.g.x.g.x.go' }) } },
  { name: 'Homeward march', root: 65, bpm: 116, meter: 16, swing: 0, lead: 'brass', harmony: 'piccolo', harmonyOctave: 12, pad: 'softPad', bass: 'tuba', comp: 'stabs', arp: 'piccolo', arpOctave: 12,
    chords: { A: chords('0 7 9m 5 0 2m 7dom 0'), B: chords('5 0 7 9m 5 0 2m 7dom') },
    melody: {
      A: line('0 . 0 4 7 - 12 - | 14 - 11 - 7 - . 7 | 9 - 12 - 14 - 12 9 | 12 - - - 9 - 5 - | 0 . 0 4 7 - 12 - | 14 - 12 - 9 - 5 - | 7 - 9 - 10 - 11 - | 12 - - - 12 . . .'),
      B: line('17 - - 14 12 - 9 - | 12 - 16 - 19 - - - | 14 - - 11 14 - 19 - | 17 - 16 - 14 - 12 - | 17 - 14 - 12 - 9 - | 12 - 16 - 19 - 24 - | 21 - 19 - 17 - 14 - | 19 - - 16 14 - 11 -'),
    },
    bassLine: line('0 - - - . . . . 7 - - - . . . .'), compHits: line('. . . . 0 - . . . . . . 0 - . 0'),
    drums: { light: drums({ k: 'x.......x.......', s: 'g.g.g.g.g.g.g.gg' }), full: drums({ k: 'x.......x.......', s: 'g...x.gg..g.x.gx', h: 'x.x.x.x.x.x.x.x.' }) } },
  { name: 'Prism nocturne', root: 57, bpm: 108, meter: 16, swing: 0, lead: 'synthLead', leadOctave: -12, harmony: 'glassArp', harmonyOctave: 0, pad: 'wideStrings', bass: 'driveBass', arp: 'glassArp', arpOctave: 0, arpAlways: true,
    chords: { A: chords('0m 8 3 10 0m 8 5m 7'), B: chords('8 10 7m 0m 8 10 7dom 7dom') },
    melody: {
      A: line('12 - - - - - 15 14 | 12 - - - 8 - - - | 7 - - 10 12 - 15 - | 14 - - - 10 - - - | 12 - - - - - 15 17 | 20 - - - 19 - 15 - | 17 - - 15 14 - 12 - | 11 - - - 14 - - -'),
      B: line('24 - - - 20 - 19 - | 22 - - - 19 - 17 - | 19 - - - 22 - 26 - | 24 - - - - - . . | 20 - 24 - 27 - 24 - | 26 - 22 - 19 - 22 - | 23 - - - 26 - 29 - | 31 - - - . . . .'),
    },
    bassLine: line('0 . 12 . 0 . 12 . 0 . 12 . 0 . 12 .'),
    drums: { light: drums({ k: 'x.......x.......', h: '..x...x...x...x.' }), full: drums({ k: 'x...x...x...x...', s: '....X.......X...', h: '..o...o...o...o.' }) } },
  { name: 'Mushroom minuet', root: 67, bpm: 138, meter: 16, swing: 0, lead: 'chip', leadOctave: -12, harmony: 'chipEcho', harmonyOctave: -12, pad: null, bass: 'chipBass', bassOctave: 12, arp: 'chipArp', arpOctave: 0,
    chords: { A: chords('0 9m 5 7 0 4m 5 7'), B: chords('5 7 4m 9m 2m 7 0 7dom') },
    melody: {
      A: line('0 4 7 4 12 - 11 12 | 16 - 12 - 9 - 7 9 | 12 - 9 12 17 - 16 14 | 14 - - 11 7 - . . | 0 4 7 12 16 - 14 12 | 11 - 7 - 4 - 7 11 | 12 - 16 - 14 - 12 9 | 11 - 14 - 19 - . .'),
      B: line('17 - 16 - 12 - 9 - | 14 - 18 - 21 - 19 18 | 19 - 16 - 11 - 16 19 | 21 - - 19 16 - 12 - | 14 - 17 - 21 - 17 14 | 18 - 21 - 26 - 24 21 | 19 - 24 - 23 - 21 19 | 18 - 21 - 24 - 26 -'),
    },
    bassLine: line('0 . 12 . 7 . 12 . 0 . 12 . 7 . 12 .'),
    drums: { light: drums({ k: 'x.......x.......', h: '..x...x...x...x.' }), full: drums({ k: 'x.....x...x.....', s: '....x.......x..g', h: 'x.x.x.x.x.x.x.x.' }) } },
];

const SKILL_NOTES = { climber: 72, floater: 79, bomber: 43, blocker: 48, builder: 64, basher: 55, miner: 52, digger: 50,
  walker: 60, turner: 62, runner: 76, platformer: 67, jumper: 81, swimmer: 69, stoner: 45, shield: 84 };
const PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 28];
const MIN_GAP = { spawn: .06, save: .035, lost: .05, boom: .03, spring: .06, portal: .06, assign: .02 };
const INTRO_BARS = 2;

export class Soundscape {
  constructor(context) {
    this.context = context;
    const c = context;
    this.master = c.createDynamicsCompressor();
    this.master.threshold.value = -16; this.master.knee.value = 12; this.master.ratio.value = 5;
    this.master.attack.value = .004; this.master.release.value = .18;
    this.master.connect(c.destination);
    this.impulseBuffer = this.impulse(2.6);

    // music (user volume) -> duck (dips under big effects) -> compressor; effects (user volume) -> compressor.
    this.duck = c.createGain(); this.duck.connect(this.master);
    this.music = c.createGain(); this.music.gain.value = 0; this.music.connect(this.duck);
    this.effects = c.createGain(); this.effects.gain.value = .6; this.effects.connect(this.master);
    this.buses = new Map([[this.music, this.bus(this.music)], [this.effects, this.bus(this.effects)]]);

    this.noiseBuffer = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const samples = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    this.crunch = c.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh((i / 511.5 - 1) * 4) * .8;
    this.crunch.curve = curve; this.crunch.connect(this.buses.get(this.effects).input);

    this.volume = .35; this.next = 0; this.step = 0; this.tension = 0; this.sweep = 1;
    this.track = TRACKS[0]; this.lastLead = null;
    this.lastRescue = -10; this.rescueChain = 0; this.last = {}; this.booms = [];
  }

  // Each bus has its own reverb and echo ahead of its volume, so the volume sliders scale the wet signal too.
  bus(volume) {
    const c = this.context, input = c.createGain(), reverb = c.createConvolver(), reverbReturn = c.createGain();
    const echo = c.createDelay(2), feedback = c.createGain(), tone = c.createBiquadFilter();
    const reverbIn = c.createGain(), echoIn = c.createGain();
    input.connect(volume);
    reverb.buffer = this.impulseBuffer; reverbReturn.gain.value = .5;
    reverbIn.connect(reverb); reverb.connect(reverbReturn); reverbReturn.connect(volume);
    echo.delayTime.value = .33; feedback.gain.value = .38; tone.type = 'lowpass'; tone.frequency.value = 2400;
    echoIn.connect(echo); echo.connect(tone); tone.connect(feedback); feedback.connect(echo);
    tone.connect(volume); tone.connect(reverbIn);
    return { input, reverb: reverbIn, echo: echoIn, delay: echo };
  }

  impulse(seconds) {
    const c = this.context, length = Math.floor(c.sampleRate * seconds), buffer = c.createBuffer(2, length, c.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      let smooth = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        smooth += ((Math.random() * 2 - 1) - smooth) * (.9 - t * .75);
        data[i] = smooth * (1 - t) ** 2.4 * Math.min(1, i / (c.sampleRate * .012));
      }
    }
    return buffer;
  }

  // Connects a voice to its bus (or the crunch distortion) and to that bus's reverb and echo.
  route(node, out, { send = 0, echo = 0, pan = 0 } = {}) {
    const c = this.context, nodes = [], bus = this.buses.get(out) || this.buses.get(this.effects);
    let tail = node;
    if (pan && c.createStereoPanner) {
      const panner = c.createStereoPanner(); panner.pan.value = Math.max(-1, Math.min(1, pan));
      node.connect(panner); tail = panner; nodes.push(panner);
    }
    tail.connect(this.buses.has(out) ? bus.input : out);
    for (const [amount, target] of [[send, bus.reverb], [echo, bus.echo]]) {
      if (!amount) continue;
      const gain = c.createGain(); gain.gain.value = amount;
      tail.connect(gain); gain.connect(target); nodes.push(gain);
    }
    return nodes;
  }

  voice(p, midi, time, duration, velocity = 1, out = this.music, pan = 0) {
    if (out === this.music) { time += Math.random() * .006; velocity *= .9 + Math.random() * .15; }
    if (p.fm) return this.bell(p, midi, time, duration, velocity, out, pan);
    const c = this.context, frequency = mtof(midi), peak = p.vol * velocity;
    const amp = c.createGain(), filter = c.createBiquadFilter();
    const attack = p.attack ?? .005, release = p.release ?? .1, end = time + Math.max(duration, attack + .01);
    filter.type = 'lowpass'; filter.Q.value = p.q ?? .7;
    const cutoff = Math.min(18000, (p.cutoff ?? 8000) * (p.sweep ? this.sweep : 1)), env = p.filterEnv ?? 0;
    if (p.swell) {
      filter.frequency.setValueAtTime(cutoff, time);
      filter.frequency.linearRampToValueAtTime(cutoff + env, time + p.swell);
      filter.frequency.setTargetAtTime(cutoff + env * .35, time + p.swell, .25);
    } else {
      filter.frequency.setValueAtTime(cutoff + env, time);
      if (env) filter.frequency.setTargetAtTime(cutoff, time + .004, p.decay ?? .15);
    }
    amp.gain.setValueAtTime(.0001, time);
    amp.gain.linearRampToValueAtTime(peak, time + attack);
    amp.gain.setTargetAtTime(peak * (p.sustain ?? .7), time + attack, p.decay ?? .15);
    amp.gain.setTargetAtTime(.0001, end, release / 4);
    const stop = end + release * 1.6;
    const oscillators = [], voices = p.voices || 1;
    let lfo, lfoGain;
    if (p.vibrato) {
      lfo = c.createOscillator(); lfoGain = c.createGain();
      lfo.frequency.value = p.vibrato;
      lfoGain.gain.setValueAtTime(0, time);
      lfoGain.gain.linearRampToValueAtTime(p.depth ?? 10, time + (p.vibratoDelay ?? .12) + .15);
      lfo.connect(lfoGain); lfo.start(time); lfo.stop(stop);
    }
    for (let i = 0; i < voices; i++) {
      const osc = c.createOscillator();
      osc.type = p.wave || 'triangle';
      osc.detune.value = voices > 1 ? (i - (voices - 1) / 2) * (p.spread ?? 8) : 0;
      if (p.glideFrom) {
        osc.frequency.setValueAtTime(mtof(p.glideFrom), time);
        osc.frequency.exponentialRampToValueAtTime(frequency, time + (p.glide ?? .05));
      } else osc.frequency.setValueAtTime(frequency, time);
      if (lfoGain) lfoGain.connect(osc.detune);
      osc.connect(filter); osc.start(time); osc.stop(stop); oscillators.push(osc);
    }
    if (p.sub) {
      const sub = c.createOscillator(), subGain = c.createGain();
      sub.type = 'sine'; sub.frequency.value = frequency / (frequency > 70 ? 2 : 1); subGain.gain.value = .6;
      sub.connect(subGain); subGain.connect(amp); sub.start(time); sub.stop(stop); oscillators.push(sub);
    }
    filter.connect(amp);
    const extra = this.route(amp, out, { send: p.send, echo: p.echo, pan });
    oscillators[0].onended = () => [...oscillators, lfo, lfoGain, filter, amp, ...extra].forEach(node => node?.disconnect());
  }

  // Two-operator FM: electric piano at ratio 1, music box and chimes at higher ratios.
  bell(p, midi, time, duration, velocity = 1, out = this.music, pan = 0) {
    const c = this.context, frequency = mtof(midi), peak = p.vol * velocity, decay = p.decay ?? .5;
    const carrier = c.createOscillator(), modulator = c.createOscillator(), depth = c.createGain(), amp = c.createGain();
    carrier.frequency.value = frequency; modulator.frequency.value = frequency * p.fm;
    depth.gain.setValueAtTime(frequency * p.index, time);
    depth.gain.setTargetAtTime(frequency * p.index * .15, time, decay * .5);
    amp.gain.setValueAtTime(.0001, time);
    amp.gain.linearRampToValueAtTime(peak, time + .003);
    amp.gain.setTargetAtTime(.0001, time + .003, decay);
    const end = time + Math.max(duration, .05);
    amp.gain.setTargetAtTime(.0001, end, .06);
    modulator.connect(depth); depth.connect(carrier.frequency); carrier.connect(amp);
    const stop = Math.min(end + .4, time + decay * 6);
    carrier.start(time); modulator.start(time); carrier.stop(stop); modulator.stop(stop);
    const extra = this.route(amp, out, { send: p.send, echo: p.echo, pan });
    carrier.onended = () => [carrier, modulator, depth, amp, ...extra].forEach(node => node.disconnect());
  }

  // Filtered noise burst: hats, snares, whooshes, crunches and explosions.
  hiss(time, { type = 'highpass', freq = 6000, to, sweep = .2, q = .8, vol = .1, decay = .05, length, send = 0, echo = 0, pan = 0, out = this.music, attack = .001 } = {}) {
    const c = this.context, source = c.createBufferSource(), filter = c.createBiquadFilter(), amp = c.createGain();
    source.buffer = this.noiseBuffer; source.loop = true;
    filter.type = type; filter.Q.value = q;
    filter.frequency.setValueAtTime(freq, time);
    if (to) filter.frequency.exponentialRampToValueAtTime(to, time + sweep);
    amp.gain.setValueAtTime(.0001, time);
    amp.gain.linearRampToValueAtTime(vol, time + attack);
    amp.gain.setTargetAtTime(.0001, time + attack, decay);
    source.connect(filter); filter.connect(amp);
    const extra = this.route(amp, out, { send, echo, pan });
    source.start(time, Math.random() * 1.5); source.stop(time + (length ?? attack + decay * 7));
    source.onended = () => [source, filter, amp, ...extra].forEach(node => node.disconnect());
  }

  // Pitched sine drop: kicks, toms, thuds and sub booms.
  thump(time, { from = 150, to = 45, drop = .12, vol = .5, decay = .12, out = this.music, wave = 'sine', pan = 0, send = 0 } = {}) {
    const c = this.context, osc = c.createOscillator(), amp = c.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(from, time);
    osc.frequency.exponentialRampToValueAtTime(to, time + drop);
    amp.gain.setValueAtTime(.0001, time);
    amp.gain.linearRampToValueAtTime(vol, time + .003);
    amp.gain.setTargetAtTime(.0001, time + .01, decay);
    osc.connect(amp);
    const extra = this.route(amp, out, { send, pan });
    osc.start(time); osc.stop(time + decay * 7 + .02);
    osc.onended = () => [osc, amp, ...extra].forEach(node => node.disconnect());
  }

  kick(time, velocity) {
    this.thump(time, { from: 160, to: 44, drop: .11, vol: .62 * velocity, decay: .11 });
    this.hiss(time, { freq: 3500, vol: .05 * velocity, decay: .006 });
  }
  snare(time, velocity) {
    this.hiss(time, { type: 'bandpass', freq: 2400, q: .7, vol: .26 * velocity, decay: .06, send: .3 });
    this.thump(time, { from: 240, to: 175, drop: .04, vol: .26 * velocity, decay: .045, wave: 'triangle', send: .15 });
  }
  hat(time, velocity) {
    const open = velocity === 'open';
    this.hiss(time, { freq: 7800, vol: open ? .045 : .055 * velocity, decay: open ? .11 : .016, pan: .25, send: open ? .1 : 0 });
  }
  crash(time) { this.hiss(time, { freq: 4800, vol: .07, decay: .55, send: .35, pan: -.2 }); }
  tom(time, pitch, velocity) {
    this.thump(time, { from: pitch * 1.6, to: pitch, drop: .06, vol: .4 * velocity, decay: .14, pan: (pitch - 140) / 200, send: .15 });
  }

  // Ducks the score briefly under fanfares and explosions.
  duckMusic(depth, hold) {
    const now = this.context.currentTime, gain = this.duck.gain;
    gain.cancelScheduledValues(now); gain.setValueAtTime(gain.value, now);
    gain.setTargetAtTime(depth, now, .015); gain.setTargetAtTime(1, now + hold, .35);
  }

  effect(type, detail = {}) {
    const c = this.context, now = c.currentTime + .005, fx = this.effects;
    if (MIN_GAP[type] && now - (this.last[type] ?? -1) < MIN_GAP[type]) return;
    this.last[type] = now;
    const pan = Number.isFinite(detail.x) ? (detail.x / WIDTH * 2 - 1) * .7 : 0;
    const key = 60 + (this.track.root % 12);
    const play = (p, midi, time, duration, velocity = 1, panning = pan) => this.voice(p, midi, time, duration, velocity, fx, panning);

    if (type === 'won') {
      this.duckMusic(.15, 2.6);
      const brass = { ...INSTRUMENTS.brass, vol: .05, echo: 0, send: .45 };
      const hits = [[0, [0, 4, 7, 12], .14], [.18, [0, 4, 7, 12], .14], [.36, [5, 9, 12, 17], .14], [.54, [7, 11, 14, 19], .3], [.9, [-12, 0, 4, 7, 12, 16, 19], 1.7]];
      for (const [offset, notes, length] of hits) notes.forEach((n, i) => play(brass, key + n, now + offset, length, offset > .8 ? 1.2 : 1, (i / notes.length - .5) * .8));
      for (let i = 0; i < 8; i++) this.tom(now + .54 + i * .045, 70, .45 + i * .07);
      this.thump(now + .9, { from: 120, to: 40, drop: .3, vol: .7, decay: .4, out: fx });
      this.hiss(now + .9, { freq: 4500, vol: .14, decay: .9, send: .5, out: fx });
      [12, 16, 19, 24, 28, 31, 36].forEach((n, i) => play(INSTRUMENTS.musicBox, key + n, now + 1 + i * .07, .6, 1.4, (i % 2 ? .5 : -.5)));
      return;
    }
    if (type === 'defeat') {
      this.duckMusic(.2, 2.4);
      const trombone = { wave: 'sawtooth', voices: 2, spread: 6, vol: .07, attack: .03, sustain: .85, release: .25, cutoff: 900, filterEnv: 900, swell: .12, q: 4, send: .35 };
      [3, 2, 1].forEach((n, i) => play(trombone, key - 12 + n, now + i * .38, .3, 1, 0));
      play({ ...trombone, vibrato: 6, depth: 45, vibratoDelay: .15 }, key - 12, now + 1.14, 1.2, 1, 0);
      this.thump(now + 1.14, { from: 90, to: 50, drop: .2, vol: .3, decay: .2, out: fx });
      return;
    }
    if (type === 'warning') {
      const remaining = detail.remaining ?? 30;
      this.tension = remaining <= 10 ? 2 : 1;
      if (remaining <= 5) {
        play({ wave: 'square', vol: .045, attack: .003, sustain: .8, release: .04, cutoff: 2600, send: .15 }, 88, now, .07, 1, 0);
        play({ wave: 'square', vol: .045, attack: .003, sustain: .8, release: .04, cutoff: 2600, send: .15 }, 84, now + .1, .07, 1, 0);
      } else {
        play({ ...INSTRUMENTS.musicBox, fm: 2.01, index: 3, decay: .6, vol: .07 }, 84, now, .5, 1, -.2);
        play({ ...INSTRUMENTS.musicBox, fm: 2.01, index: 3, decay: .8, vol: .06 }, 79, now + .16, .7, 1, .2);
      }
      this.hiss(now, { freq: 6000, vol: .05, decay: .008, out: fx });
      return;
    }
    if (type === 'crystal') {
      [0, 4, 7, 11, 14, 19].forEach((n, i) => play({ ...INSTRUMENTS.musicBox, fm: 4.1, index: 1.6, vol: .055, decay: .7, send: .6, echo: .35 }, key + 19 + n, now + i * .045, .8, 1 - i * .08, pan + (i % 2 ? .3 : -.3)));
      this.hiss(now, { freq: 9000, vol: .03, decay: .35, send: .5, out: fx, pan });
      return;
    }
    if (type === 'switch') {
      this.hiss(now, { type: 'lowpass', freq: 900, vol: .25, decay: .04, out: fx, pan });
      this.thump(now, { from: 120, to: 60, drop: .05, vol: .35, decay: .06, out: fx, pan, wave: 'square' });
      for (let i = 0; i < 4; i++) this.hiss(now + .12 + i * .05, { type: 'bandpass', freq: 3000, q: 3, vol: .12, decay: .01, out: fx, pan });
      play({ wave: 'sawtooth', voices: 2, spread: 12, vol: .05, attack: .05, sustain: .8, release: .25, cutoff: 500, filterEnv: 2500, swell: .4, q: 6, send: .4, glideFrom: 43, glide: .45 }, 55, now + .12, .4, 1);
      play(INSTRUMENTS.musicBox, key + 19, now + .55, .5, 1.2);
      return;
    }
    if (type === 'portal') {
      this.hiss(now, { type: 'bandpass', freq: 250, to: 6000, sweep: .35, q: 5, vol: .22, decay: .22, attack: .12, out: fx, pan, send: .5, echo: .3 });
      play({ wave: 'sine', vol: .07, attack: .02, sustain: .9, release: .2, vibrato: 14, depth: 60, vibratoDelay: 0, glideFrom: key - 12, glide: .3, send: .55, echo: .3 }, key + 24, now, .32, 1);
      [24, 31, 36].forEach((n, i) => play(INSTRUMENTS.musicBox, key + n, now + .3 + i * .04, .4, .9, -pan));
      return;
    }
    if (type === 'boom') {
      this.booms = this.booms.filter(t => now - t < .6); this.booms.push(now);
      const scale = 1 / (1 + (this.booms.length - 1) * .4), pitch = .8 + Math.random() * .45;
      this.duckMusic(1 - .5 * scale, .25);
      this.hiss(now, { type: 'lowpass', freq: 5000 * pitch, to: 160 * pitch, sweep: .7, q: 1.5, vol: .5 * scale, decay: .32, out: this.crunch, pan, send: .4 });
      this.thump(now, { from: 140 * pitch, to: 30, drop: .25, vol: .95 * scale, decay: .28, out: fx, pan });
      this.thump(now, { from: 70 * pitch, to: 30, drop: .3, vol: .5 * scale, decay: .4, out: this.crunch, pan });
      for (let i = 0; i < 6; i++) this.hiss(now + .05 + Math.random() * .5, { type: 'bandpass', freq: 1500 + Math.random() * 3000, q: 4, vol: .18 * scale, decay: .006, out: fx, pan: pan + Math.random() * .6 - .3 });
      return;
    }
    if (type === 'save') {
      this.rescueChain = now - this.lastRescue < 1.3 ? Math.min(this.rescueChain + 1, PENTATONIC.length - 1) : 0;
      this.lastRescue = now;
      const note = key + 12 + PENTATONIC[this.rescueChain];
      play({ ...INSTRUMENTS.musicBox, fm: 2, index: 1.8, vol: .07, decay: .45, send: .5, echo: .25 }, note, now, .5, 1);
      play({ ...INSTRUMENTS.musicBox, fm: 3.5, index: 1.2, vol: .035, decay: .3 }, note + 12, now + .05, .3, 1, -pan);
      if (this.rescueChain >= 4) play({ ...INSTRUMENTS.musicBox, vol: .03 }, note + 19, now + .1, .3, 1, pan * -.5);
      this.hiss(now, { freq: 10000, vol: .025, decay: .12, send: .4, out: fx, pan });
      return;
    }
    if (type === 'lost') {
      play({ wave: 'sine', vol: .07, attack: .005, sustain: .9, release: .1, vibrato: 9, depth: 30, vibratoDelay: 0, glideFrom: 84, glide: .32, send: .2 }, 62, now, .3, 1);
      this.thump(now + .3, { from: 140, to: 60, drop: .08, vol: .3, decay: .07, out: fx, pan });
      this.hiss(now + .3, { type: 'lowpass', freq: 1200, vol: .14, decay: .05, out: fx, pan });
      return;
    }
    if (type === 'spawn') {
      play({ wave: 'sine', vol: .05, attack: .002, sustain: .4, decay: .05, release: .04, glideFrom: 70, glide: .05, send: .2 }, 82, now, .06, 1);
      this.hiss(now, { type: 'bandpass', freq: 2200, q: 2, vol: .05, decay: .01, out: fx, pan });
      return;
    }
    if (type === 'spring') {
      play({ wave: 'sine', voices: 2, spread: 20, vol: .09, attack: .002, sustain: .7, decay: .2, release: .2, vibrato: 16, depth: 90, vibratoDelay: .02, glideFrom: 45, glide: .07, send: .3 }, 72, now, .38, 1);
      this.thump(now, { from: 200, to: 80, drop: .04, vol: .25, decay: .04, out: fx, pan });
      return;
    }
    if (type === 'assign') {
      const skill = detail.skill, note = SKILL_NOTES[skill] || 72;
      const pluck = { wave: 'triangle', vol: .07, attack: .002, sustain: .2, decay: .08, release: .1, cutoff: 3000, filterEnv: 3000, send: .25, echo: .12 };
      this.hiss(now, { freq: 5000, vol: .04, decay: .006, out: fx, pan });
      if (skill === 'bomber') {
        for (let i = 0; i < 3; i++) this.hiss(now + i * .07, { type: 'bandpass', freq: 3200, q: 6, vol: .14, decay: .008, out: fx, pan });
        this.hiss(now + .2, { type: 'highpass', freq: 5000, vol: .04, decay: .25, attack: .05, out: fx, pan });
        play({ ...pluck, wave: 'square', cutoff: 800 }, note, now, .12, 1);
      } else if (skill === 'blocker') {
        this.thump(now, { from: 180, to: 70, drop: .05, vol: .45, decay: .07, out: fx, pan });
        play({ ...pluck, wave: 'square', cutoff: 1000 }, note + 12, now, .1, 1);
      } else if (skill === 'builder' || skill === 'platformer') {
        for (let i = 0; i < 2; i++) play({ fm: 2.76, index: 1.8, vol: .04, decay: .12, send: .25 }, note + 12 + i * 5, now + i * .09, .15, 1);
      } else if (skill === 'basher' || skill === 'miner' || skill === 'digger' || skill === 'stoner') {
        this.hiss(now, { type: 'bandpass', freq: 700, to: 300, sweep: .15, q: 1.5, vol: .3, decay: .05, out: this.crunch, pan });
        play({ ...pluck, wave: 'sawtooth', cutoff: 600 }, note, now, .14, 1.2);
      } else if (skill === 'floater') {
        this.hiss(now, { type: 'bandpass', freq: 600, to: 3500, sweep: .3, q: 3, vol: .1, decay: .12, attack: .1, out: fx, pan, send: .4 });
        play({ ...pluck, wave: 'sine', glideFrom: note - 12, glide: .2, sustain: .7, decay: .3 }, note, now, .3, 1);
      } else if (skill === 'climber') {
        [0, 4, 7, 12].forEach((n, i) => play(pluck, note + n, now + i * .035, .08, 1));
      } else if (skill === 'swimmer') {
        for (let i = 0; i < 3; i++) play({ wave: 'sine', vol: .05, attack: .002, sustain: .3, decay: .04, release: .04, glideFrom: note - 7 + i * 3, glide: .04 }, note + i * 4, now + i * .06, .05, 1);
      } else if (skill === 'shield') {
        [0, 7, 12, 16].forEach(n => play({ ...INSTRUMENTS.musicBox, fm: 1.5, index: 1, decay: .5, vol: .04, send: .6 }, note - 12 + n, now, .5, 1));
      } else if (skill === 'runner' || skill === 'jumper') {
        play({ ...pluck, wave: 'square', cutoff: 2500, glideFrom: note - 12, glide: .06, vol: .045 }, note, now, .1, 1);
      } else if (skill === 'turner') {
        play(pluck, note, now, .06, 1, -.5); play(pluck, note + 5, now + .06, .08, 1, .5);
      } else {
        play(pluck, note, now, .1, 1); play({ ...pluck, vol: .035 }, note + 7, now + .03, .1, 1);
      }
    }
  }

  // Plays one sixteenth of the current track. Song form: 2 intro bars, then A, B, A with harmony, B with a breakdown.
  playStep(time, stepDuration) {
    const track = this.track, meter = track.meter, bar = Math.floor(this.step / meter) - INTRO_BARS, step = this.step % meter;
    const phrase = bar < 0 ? -1 : Math.floor(bar / 8) % 4, barInPhrase = ((bar % 8) + 8) % 8, section = phrase % 2 ? 'B' : 'A';
    const chord = track.chords[section][barInPhrase], key = track.root;
    const breakdown = phrase === 3 && barInPhrase < 4;
    // Filters open across each phrase and close again in the breakdown.
    this.sweep = bar < 0 ? .5 : breakdown ? .4 + barInPhrase * .15 : .7 + barInPhrase / 8 * (.5 + phrase * .2);
    const holdSteps = length => length * stepDuration;

    if (step === 0 && track.pad) {
      const low = key - 7;
      chord.intervals.forEach((interval, i) => this.voice(INSTRUMENTS[track.pad], fold(key + chord.root + interval, low), time, stepDuration * meter * .97, 1, this.music, (i / (chord.intervals.length - 1) - .5) * .8));
    }
    if (bar >= -1 && !(breakdown && barInPhrase < 2)) {
      const event = track.bassLine[step], root = fold(key + chord.root, key - 29 + (track.bassOctave || 0));
      if (event) this.voice(INSTRUMENTS[track.bass], root + event.note, time, holdSteps(event.length) * .9);
      else if (this.tension === 2 && step % 4 === 2) this.voice(INSTRUMENTS[track.bass], root + 12, time, stepDuration * .8, .6);
    }
    if (track.compHits && bar >= 0) {
      const hit = track.compHits[step];
      if (hit) chord.intervals.forEach((interval, i) => this.voice(INSTRUMENTS[track.comp], fold(key + chord.root + interval, key - 2), time, holdSteps(hit.length), .9, this.music, i % 2 ? .35 : -.35));
    }
    const arpOn = bar >= 0 && (track.arpAlways ? !(breakdown && barInPhrase < 2) : phrase >= 1 && !breakdown);
    if (arpOn && (track.arpAlways || step % 2 === 0)) {
      const tones = chord.intervals.map(interval => fold(key + chord.root + interval, key));
      const order = [0, 1, 2, 3, 2, 1].map(i => i < tones.length ? tones[i] : tones[0] + 12);
      const index = track.arpAlways ? step : step / 2;
      this.voice(INSTRUMENTS[track.arp], order[index % order.length] + (track.arpOctave || 0) + (index % 12 >= 6 ? 12 : 0), time, stepDuration * 1.5, .9, this.music, index % 2 ? .45 : -.45);
    }
    if (bar >= 0 && step % 2 === 0) {
      const event = track.melody[section][barInPhrase * meter / 2 + step / 2];
      if (event) {
        const note = key + event.note + (track.leadOctave || 0);
        const p = INSTRUMENTS[track.lead];
        this.voice(p.glide && this.lastLead ? { ...p, glideFrom: this.lastLead } : p, note, time, holdSteps(event.length * 2) * .92, 1, this.music, -.1);
        this.lastLead = note;
        if (phrase === 2 || (phrase === 3 && !breakdown)) this.voice(INSTRUMENTS[track.harmony], note + (track.harmonyOctave ?? -12), time + .012, holdSteps(event.length * 2) * .9, .8, this.music, .3);
      }
    }
    if (bar >= -1 && (!breakdown || barInPhrase >= 2)) {
      const fill = bar >= 0 && barInPhrase === 7 && step >= meter / 2;
      const pattern = bar < 0 || breakdown || phrase === 0 ? track.drums.light : track.drums.full;
      if (bar === -1 && step < meter / 2) return;
      if (step === 0 && bar >= 0 && barInPhrase === 0) this.crash(time);
      if (pattern.k[step]) this.kick(time, pattern.k[step]);
      if (fill) {
        const progress = (step - meter / 2) / (meter / 2);
        if (step % 2 === 0 || progress > .5) {
          if (progress < .5) this.tom(time, 210 - progress * 160, .6 + progress * .4);
          else this.snare(time, .5 + progress * .6);
        }
      } else if (pattern.s[step]) this.snare(time, pattern.s[step]);
      const hat = this.tension ? (step % 2 ? .45 : .9) : pattern.h[step];
      if (hat) this.hat(time, hat);
    }
  }

  update(active, level = 0) {
    const now = this.context.currentTime;
    if (this.level !== level) {
      this.level = level; this.step = 0; this.next = now + .05; this.tension = 0; this.lastLead = null;
      this.track = TRACKS[Math.floor(level / 8) % TRACKS.length];
      for (const bus of this.buses.values()) bus.delay.delayTime.setTargetAtTime(60 / this.track.bpm * .75, now, .05);
    }
    this.music.gain.setTargetAtTime(active ? this.volume : 0, now, .02);
    if (!active) { this.next = now; return; }
    this.next = Math.max(this.next, now);
    const stepDuration = 60 / (this.track.bpm * (1 + this.tension * .05)) / 4;
    while (this.next < now + .12) {
      const swing = this.step % 2 ? this.track.swing * stepDuration : 0;
      this.playStep(this.next + swing, stepDuration);
      this.step++; this.next += stepDuration;
    }
  }
}
