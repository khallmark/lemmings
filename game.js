import { Game, TICK_RATE } from './engine.js';
import { LEVELS, SKILLS, INTRODUCTIONS, CHAPTERS } from './levels.js';
import { ROUTES } from './routes.js';
import { Renderer } from './renderer.js';
import { Soundscape, TRACKS } from './audio.js';
import { Playback, Records, playable, skillsUsed } from './replay.js';

const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2, '0');
const skillName = id => SKILLS.find(skill => skill.id === id)?.name || id;
const clock = seconds => `${Math.floor(seconds / 60)}:${pad(seconds % 60)}`;
const PERMANENT = ['climber', 'floater', 'runner', 'swimmer', 'shield'];
const KINDS = { skill: 'New skill', element: 'New element', combo: 'New combo' };
const canvas = $('world'), viewport = $('viewport'), stage = viewport.parentElement;
const minimap = $('minimap'), mapBar = minimap.parentElement;
const renderer = new Renderer(canvas);
const modal = $('modal');
const params = new URL(location.href).searchParams;
const demo = params.get('demo') === '1';
let storage = null;
try { storage = localStorage; } catch { /* Private browsing may disable storage. Playing still works. */ }
const records = new Records(storage, 'gnomes-v2-records');
// The level that introduces each skill, for the tooltip on locked slots.
const unlockedAt = Object.fromEntries(LEVELS.map((level, i) => [level.introduces.id, i]));
const perfect = (level, saved) => saved === level.total;

let game, levelIndex = 0, selected = null, paused = false, speed = demo ? 3 : 1, zoom = 1;
let playback = null; // Drives the game from recorded inputs in the demo tour and replays.
let watching = null; // The replay being watched: { entry, label }.
let intermission = 0, lastResult = null;
let hovered = null, pointer = null, keyboardTarget = null, lastTime = 0, accumulator = 0;
let following = null;
let audio, soundscape, sound = false, resultShown = false;
const held = new Set();

function announce(message) { $('announcement').textContent = message; }
function tone(type, detail) { if (sound && soundscape) soundscape.effect(type, detail); }

TRACKS.forEach((track, i) => $('track').add(new Option(track.name, i)));
try {
  $('music-enabled').checked = localStorage.getItem('lemmings-music-enabled') !== 'false';
  const track = localStorage.getItem('lemmings-track');
  if (Array.from($('track').options).some(option => option.value === track)) $('track').value = track;
} catch { /* Audio preferences are optional. */ }
$('track').onchange = () => {
  try { localStorage.setItem('lemmings-track', $('track').value); } catch { /* Storage is optional. */ }
  updateUI();
};
$('music-enabled').onchange = () => {
  try { localStorage.setItem('lemmings-music-enabled', String($('music-enabled').checked)); } catch { /* Storage is optional. */ }
};

// All sixteen skills, always, in the order the campaign introduces them.
SKILLS.forEach((skill, index) => {
  const button = document.createElement('button');
  button.className = 'skill'; button.dataset.skill = skill.id;
  const key = `${index >= 8 ? '⇧' : ''}${index % 8 + 1}`;
  button.dataset.key = key;
  button.innerHTML = `<span class="key">${key}</span><img class="icon" src="art/skills/${skill.id}.webp" alt=""><span class="name">${skill.name}</span><span class="count">0</span><span class="new" hidden>NEW</span>`;
  button.addEventListener('click', () => chooseSkill(skill.id));
  $('skills').append(button);
});

function chooseSkill(id) {
  if (demo || watching || !(game.skills[id] > 0)) return;
  selected = id;
  const skill = SKILLS.find(s => s.id === id);
  $('hint').textContent = skill.help;
  $('selection-note').textContent = `${skill.name} selected. Click a gnome.`;
  announce(`${skill.name} selected. ${game.skills[id]} remaining.`);
  updateUI();
}

// One world pixel is drawn at this many CSS pixels. The whole level fits the
// window when it can; on small screens it stays readable and scrolls instead.
const base = () => Math.min(3, Math.max(0.75, Math.min(stage.clientWidth / game.width, stage.clientHeight / game.height)));
const scale = () => base() * zoom;

function layout() {
  const s = scale();
  canvas.style.width = `${game.width * s}px`;
  canvas.style.height = `${game.height * s}px`;
  minimap.width = Math.round(game.width / 4); minimap.height = Math.round(game.height / 4);
  mapBar.hidden = game.width * s <= stage.clientWidth + 1 && game.height * s <= stage.clientHeight + 1;
}

function centerOn(x, y) {
  const s = scale();
  viewport.scrollLeft = x * s - viewport.clientWidth / 2;
  viewport.scrollTop = y * s - viewport.clientHeight / 2;
}

function loadLevel(index, replay = null) {
  levelIndex = index;
  const level = LEVELS[index];
  const url = new URL(location.href);
  url.searchParams.set('level', index + 1);
  history.replaceState(null, '', url);
  watching = replay;
  if (!demo && !replay) {
    try { localStorage.setItem('gnomes-v2-last-level', level.id); } catch { /* Returning to an expedition is optional. */ }
    $('watch-demo').href = `?demo=1&level=${index + 1}`;
    speed = 1;
  }
  game = new Game(level);
  playback = demo ? new Playback(ROUTES[level.id][0].inputs) : replay ? new Playback(replay.entry.inputs) : null;
  paused = false; resultShown = false; hovered = null; keyboardTarget = null; pointer = null;
  accumulator = 0; following = null; intermission = 0;
  const offered = Object.keys(game.skills);
  selected = demo || replay ? null : offered.includes(level.introduces.id) ? level.introduces.id : offered[0];
  renderer.reset(game, index);
  layout();
  centerOn(...level.spawn);
  const chapter = CHAPTERS.find(c => c.number === level.chapter);
  $('level-meta').textContent = `Chapter ${chapter.number} · ${chapter.name} · Level ${pad(index + 1)} / ${pad(LEVELS.length)}`;
  $('level-title').textContent = level.name;
  $('saved-goal').textContent = `/ ${pad(level.need)} needed`;
  $('hint').textContent = level.hint;
  $('selection-note').textContent = demo || replay ? 'Watching. Your records are unchanged.' : 'Select a skill. Click a gnome.';
  $('release').value = 5; $('release-value').textContent = 5;
  $('release').disabled = demo || !!replay;
  $('replay-bar').hidden = !replay;
  $('pause-label').querySelector('span').textContent = demo || replay ? 'Resume, step, or drag the timeline to study the run.' : 'Take your time. You can still assign skills.';
  $('briefing').hidden = demo || !!replay;
  if (demo) {
    $('tour-level').value = index;
    $('tour-play').href = `?level=${index + 1}`;
    $('tour-action').textContent = ROUTES[level.id][0].name;
    game.start();
  } else if (replay) {
    $('scrub').max = replay.entry.ticks; $('scrub').value = 0;
    $('replay-info').textContent = `${replay.label} · ${replay.entry.saved}/${level.total} rescued`;
    game.start();
  } else brief();
  updateUI();
}

function brief() {
  const level = game.level;
  const intro = INTRODUCTIONS[`${level.introduces.type}:${level.introduces.id}`];
  $('briefing-kicker').textContent = `Level ${pad(levelIndex + 1)} · ${KINDS[level.introduces.type]}`;
  $('briefing-intro').hidden = !intro;
  if (intro) {
    $('intro-icon').textContent = intro.icon;
    if (level.introduces.type === 'skill') {
      const image = new Image(); image.alt = ''; image.src = `art/skills/${level.introduces.id}.webp`;
      $('intro-icon').replaceChildren(image);
    }
    $('intro-title').textContent = intro.title;
    $('intro-copy').textContent = intro.copy;
  }
  $('briefing-title').textContent = level.name;
  $('briefing-copy').textContent = level.hint;
  const best = records.best(level.id);
  $('briefing-foot').textContent = `Save ${level.need} of ${level.total} · ${clock(level.time)}${best ? ` · Best score ${best.score}` : ''}`;
  $('result-stats').hidden = true;
  $('replay').hidden = true;
  $('start').textContent = 'Let’s go! ▶';
}

function updateUI() {
  const level = game.level;
  const track = $('track').value === 'auto' ? (level.chapter - 1) % TRACKS.length : Number($('track').value);
  $('track-name').textContent = `Original score: ${TRACKS[track].name}`;
  $('out').textContent = `${pad(game.released)} / ${pad(level.total)}`;
  $('saved').textContent = pad(game.saved);
  $('goal').textContent = game.saved >= level.need ? `✓ ${perfect(level, game.saved) ? 'Perfect rescue!' : 'Goal met — rescue more for a better score!'}` : `Save ${level.need} of ${level.total} gnomes`;
  $('lost').textContent = pad(game.dead);
  $('crowd-status').textContent = `${game.released - game.saved - game.dead} in the field · ${level.total - game.released} waiting`;
  $('crystals').hidden = !level.crystals?.length;
  $('crystals').textContent = `◆ Crystals ${game.crystals.size}/${level.crystals?.length || 0} · ${game.exitOpen ? 'Exit open' : `Need ${level.requiredCrystals} to unlock`}`;
  $('time').textContent = clock(Math.max(0, level.time - Math.floor(game.tick / TICK_RATE)));
  $('rescue-fill').style.width = `${Math.min(100, game.saved / level.need * 100)}%`;
  $('pause').innerHTML = paused ? '▶ <span>Resume</span>' : 'Ⅱ <span>Pause</span>';
  $('pause').setAttribute('aria-pressed', String(paused));
  $('pause-label').hidden = !paused || game.status !== 'running';
  $('speed').innerHTML = `▶▶ <span>${speed}×</span>`;
  $('speed').setAttribute('aria-pressed', String(speed !== 1));
  for (const id of ['pause', 'step']) $(id).disabled = game.status !== 'running';
  $('follow').disabled = game.status !== 'running' || !game.lemmings.some(w => w.alive);
  $('follow').setAttribute('aria-pressed', String(following !== null));
  $('follow').textContent = following === null ? 'Follow gnome' : `Following #${following + 1}`;
  $('zoom').setAttribute('aria-pressed', String(zoom !== 1));
  $('zoom').textContent = zoom !== 1 ? 'Zoom out' : 'Zoom in';
  $('nuke').disabled = demo || !!watching || game.status !== 'running' || game.nuking;
  for (const button of $('skills').children) {
    const id = button.dataset.skill, skill = SKILLS.find(s => s.id === id);
    const offered = id in level.skills, count = game.skills[id] || 0;
    button.classList.toggle('locked', !offered);
    button.querySelector('.count').textContent = pad(count);
    button.querySelector('.new').hidden = !(level.introduces.type === 'skill' && level.introduces.id === id);
    button.disabled = demo || !!watching || !count;
    button.setAttribute('aria-pressed', String(id === selected));
    button.title = offered ? `${skill.name} (${button.dataset.key}) — ${skill.help} ${skill.pace}`
      : unlockedAt[id] > levelIndex ? `${skill.name} — unlocks in level ${unlockedAt[id] + 1}` : `${skill.name} — unlocks later in the campaign`;
    button.setAttribute('aria-label', `${skill.name}, ${offered ? `${count} remaining` : 'not unlocked yet'}`);
  }
  if (watching) {
    $('scrub').value = game.tick;
    $('scrub-value').textContent = `${(game.tick / TICK_RATE).toFixed(1)}s`;
  }
}

function openModal(title, html) {
  $('modal-title').textContent = title;
  $('modal-content').innerHTML = html;
  modal.showModal();
}

// Leaving a running attempt loses it, so ask first.
function leave(title, copy, label, action) {
  if (!demo && !watching && game.status === 'running') confirmAction(title, copy, label, action);
  else action();
}

function levelMenu() {
  if (demo) { $('tour-level').focus(); return; }
  const completed = LEVELS.filter(level => records.best(level.id)).length;
  const stars = LEVELS.filter(level => perfect(level, records.best(level.id)?.saved)).length;
  const next = LEVELS.findIndex(level => !records.best(level.id));
  openModal('Expeditions', `<p class="dialog-copy"><strong>${completed}/${LEVELS.length} completed · ★ ${stars} perfect rescues</strong><br>Every level is open. Each one teaches one new trick. Scores and replays are saved on this browser.</p>
    <div class="menu-tools"><label>Chapter <select id="chapter"><option value="all">All chapters</option>${CHAPTERS.map(c => `<option value="${c.number}">${c.number} · ${c.name}</option>`).join('')}</select></label><label>Search <input id="level-search" type="search" placeholder="Name or skill"></label></div>
    <div class="menu-tools"><label><input id="unfinished" type="checkbox"> Unfinished only</label>${next < 0 ? '' : `<button data-level="${next}">Continue → ${pad(next + 1)}</button>`}</div>
    <p id="no-levels" class="dialog-copy" hidden>No expeditions match. Try another chapter or search.</p>
    <div class="level-list">${LEVELS.map((level, i) => {
      const best = records.best(level.id), kept = records.level(level.id);
      const intro = INTRODUCTIONS[`${level.introduces.type}:${level.introduces.id}`];
      return `<button class="level-card" data-level="${i}"><small>${pad(i + 1)} · ${KINDS[level.introduces.type]}: ${intro?.title || level.introduces.id}</small>${level.name}<small>Save ${level.need} of ${level.total}</small><span class="best">${best ? `${perfect(level, best.saved) ? '★' : '✓'} Best score ${best.score} · ${best.saved} rescued` : 'Not completed yet'}</span>${kept.recent.length ? `<small>${kept.recent.length + kept.scores.length} replays saved</small>` : ''}</button>`;
    }).join('')}</div>`);
  const filterLevels = () => {
    for (const card of $('modal-content').querySelectorAll('.level-card')) {
      const level = LEVELS[Number(card.dataset.level)];
      const text = `${level.name} ${level.theme} ${Object.keys(level.skills).map(id => `${id} ${skillName(id)}`).join(' ')}`.toLowerCase();
      card.hidden = ($('chapter').value !== 'all' && level.chapter !== Number($('chapter').value)) ||
        !text.includes($('level-search').value.trim().toLowerCase()) || ($('unfinished').checked && !!records.best(level.id));
    }
    $('no-levels').hidden = !!$('modal-content').querySelector('.level-card:not([hidden])');
  };
  $('chapter').onchange = filterLevels;
  $('level-search').oninput = filterLevels;
  $('unfinished').onchange = filterLevels;
  $('modal-content').querySelectorAll('[data-level]').forEach(button => button.addEventListener('click', () => {
    const index = Number(button.dataset.level);
    modal.close();
    leave('Leave this expedition?', 'Your current attempt will end. Scores and replays are kept.', 'Change level', () => loadLevel(index));
  }));
}

function scoresDialog() {
  const level = game.level, kept = records.level(level.id);
  const row = (entry, kind, i) => `<tr><td>${kind === 'scores' ? i + 1 : entry.won ? '✓' : '✗'}</td><td>${entry.won ? entry.score : '—'}</td><td>${entry.saved}/${level.total}</td><td>${entry.used}</td><td>${(entry.ticks / TICK_RATE).toFixed(1)}s</td><td>${new Date(entry.date).toLocaleDateString()}</td><td>${playable(level, entry) ? `<button data-watch="${kind}:${i}">Watch ▶</button>` : '<small>Older version</small>'}</td></tr>`;
  const table = (kind, empty) => kept[kind].length ? `<table class="scores"><thead><tr><th>${kind === 'scores' ? '#' : ''}</th><th>Score</th><th>Saved</th><th>Skills</th><th>Time</th><th>Date</th><th></th></tr></thead><tbody>${kept[kind].map((entry, i) => row(entry, kind, i)).join('')}</tbody></table>` : `<p class="dialog-copy">${empty}</p>`;
  openModal(`${level.name}`, `<p class="dialog-copy">Score = 1000 per gnome saved, 100 per unused skill, 10 per second left. Saving one more gnome always beats style points.</p>
    <h3>High scores</h3>${table('scores', 'No wins yet. Your first rescue sets the record.')}
    <h3>Recent attempts</h3>${table('recent', 'Attempts you finish appear here, so you can rewatch them.')}`);
  $('modal-content').querySelectorAll('[data-watch]').forEach(button => button.addEventListener('click', () => {
    const [kind, i] = button.dataset.watch.split(':');
    const entry = kept[kind][Number(i)];
    modal.close();
    leave('Watch a replay?', 'Your current attempt will end.', 'Watch replay', () =>
      loadLevel(levelIndex, { entry, label: kind === 'scores' ? `High score #${Number(i) + 1}` : 'Recent attempt' }));
  }));
}

function help() {
  const mechanics = {
    water: 'Deep water drowns anyone who cannot swim. A Drifter does not help. Swimmers slip under rock on one breath, and a current (marked « or ») pushes them at their own stroke: they stall against it and race along with it.',
    portals: 'Enter the blue portal to emerge at its matching orange exit.',
    gates: 'Walk onto the numbered pressure switch to open its gate permanently.',
    springs: 'Gold spring pads launch walkers across short gaps without spending a skill.',
    wind: 'Arrow-marked wind carries open parachutes in the indicated direction.',
    conveyors: 'Gold belts add walking speed in their arrow direction. Ordinary walkers stall against them; Runners can push through.',
    patrols: 'Moving saws follow dotted rails. Their red housings mark the danger area.',
    hazards: 'Hazards are fatal without a Shield. Cycling traps are safe only while marked SAFE.',
    crystals: 'Collect crystals by walking close to them. The counter shows how many unlock HOME.',
    elevators: 'Elevators wait at each stop, then move. Whoever stands on one when it leaves rides along and keeps walking, so a rider who reaches an open edge steps off and falls. Walking into an empty shaft is a long fall.',
  };
  openModal('Small hats. Clever plans.', `<p class="dialog-copy">Gnomes walk on their own and turn at walls. Select a skill, then click a gnome. Falls over 100 pixels are fatal without a Drifter. Silver terrain is steel: nothing digs through it.</p>
    <p class="dialog-copy">Every job is slower than walking, so the crowd catches up with whoever is working. Anyone who reaches an unfinished stair walks off its end. Hold them back with a Stopper, or start the job where an early arrival is safe.</p>
    <h3>In this expedition</h3><p class="dialog-copy">${game.level.hint}</p>
    ${Object.entries(mechanics).filter(([key]) => game.level[key]?.length).map(([, text]) => `<p class="dialog-copy">${text}</p>`).join('')}
    <div class="guide">${SKILLS.filter(s => s.id in game.level.skills).map(s => { const i = SKILLS.indexOf(s); return `<div><strong>${i >= 8 ? 'Shift+' : ''}${i % 8 + 1} · ${s.name}</strong><p>${s.help}</p><p class="pace">${s.pace}</p></div>`; }).join('')}</div>
    <p class="dialog-copy" style="margin-top:22px"><b>Controls:</b> 1–8 select the first eight skills; Shift+1–8 the rest. W A S D, the mouse wheel, the edges of the field, or the map scroll big levels. Space pauses; F changes speed; period steps one tick; R restarts. Focus the field and use ←/→ to select a gnome, Enter to assign. Skills work while paused. Every attempt is saved as a replay under High scores &amp; replays.</p>`);
}

function confirmAction(title, copy, label, action) {
  openModal(title, `<p class="dialog-copy">${copy}</p><div class="dialog-actions"><button id="cancel-action">Keep playing</button><button class="primary" id="confirm-action">${label}</button></div>`);
  $('cancel-action').onclick = () => modal.close();
  $('confirm-action').onclick = () => { modal.close(); action(); };
}

function restart() {
  if (watching) loadLevel(levelIndex, watching);
  else leave('Another way home?', 'Restart this level with a fresh group and all your skills restored.', 'Restart level', () => loadLevel(levelIndex));
}

function results() {
  resultShown = true;
  const won = game.status === 'won', level = game.level;
  if (demo) {
    $('tour-action').textContent = `${game.saved}/${level.total} rescued · ${won ? 'Next expedition shortly' : 'Route failed'}`;
    if (won) intermission = 3000;
    return;
  }
  if (watching) {
    $('replay-info').textContent = `${watching.label} · finished · ${game.saved}/${level.total} rescued`;
    return;
  }
  paused = false;
  const { entry, rank } = records.add(game);
  lastResult = entry;
  $('briefing').hidden = false;
  $('briefing-intro').hidden = true;
  $('result-stats').hidden = false;
  $('replay').hidden = false;
  $('result-stats').textContent = won ? `Score ${entry.score} · ${entry.used} skill${entry.used === 1 ? "" : "s"} · ${(entry.ticks / TICK_RATE).toFixed(1)}s` : `Skills used: ${skillsUsed(game)}`;
  $('briefing-kicker').textContent = won ? rank === 1 ? '★ New best score!' : rank ? `High score #${rank}` : 'A little victory!' : 'There’s another way.';
  $('briefing-title').textContent = won ? perfect(level, game.saved) ? 'Perfect rescue!' : 'Home, sweet home.' : 'Let’s try a new plan.';
  $('briefing-copy').textContent = `${game.saved} of ${level.total} gnomes rescued. ${won ? 'The kettle is on. Hats off to you.' : `You needed ${level.need}. ${game.tick >= level.time * TICK_RATE ? 'Time ran out.' : 'Watch the run back to see where it went wrong.'}`}`;
  $('briefing-foot').textContent = won ? `Best score: ${records.best(level.id).score}` : level.hint;
  $('start').textContent = won ? levelIndex < LEVELS.length - 1 ? 'Next expedition ▶' : 'Choose an expedition ▦' : 'Try again ↻';
  announce(`${won ? 'Level complete.' : 'Level failed.'} ${game.saved} rescued.${rank ? ` High score number ${rank}.` : ''}`);
  $('start').focus({ preventScroll: true });
}

function targetable(w) { return w.alive && (Number($('direction').value) === 0 || w.dir === Number($('direction').value)); }

function nearest(x, y) {
  let best = null, distance = 24;
  for (const w of game.lemmings) if (targetable(w)) {
    const d = Math.hypot(w.x - x, w.y - 10 - y);
    if (d < distance) { best = w.id; distance = d; }
  }
  return best;
}

function toWorld(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return [(clientX - rect.left) * game.width / rect.width, (clientY - rect.top) * game.height / rect.height];
}

function assign(id) {
  if (demo || watching || !selected || !game.lemmings.some(w => w.id === id && targetable(w))) return;
  if (game.assign(id, selected)) {
    announce(`${skillName(selected)} assigned. ${game.skills[selected]} remaining.`);
    $('selection-note').textContent = `${skillName(selected)} assigned! ${game.skills[selected]} left.`;
  } else {
    const message = game.skills[selected] ? 'Cannot assign that skill here. Try a walking gnome.' : 'No uses left. Choose another skill.';
    announce(message); $('selection-note').textContent = message;
  }
  updateUI();
}

canvas.addEventListener('pointermove', event => { pointer = { x: event.clientX, y: event.clientY }; keyboardTarget = null; });
canvas.addEventListener('pointerleave', () => { pointer = null; hovered = null; });
canvas.addEventListener('click', event => assign(nearest(...toWorld(event.clientX, event.clientY))));
canvas.addEventListener('keydown', event => {
  const alive = game.lemmings.filter(targetable).sort((a, b) => a.x - b.x);
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault(); pointer = null;
    if (!alive.length) return;
    const current = alive.findIndex(w => w.id === keyboardTarget);
    const direction = event.key === 'ArrowRight' ? 1 : -1;
    const next = alive[current < 0 ? (direction > 0 ? 0 : alive.length - 1) : (current + direction + alive.length) % alive.length];
    keyboardTarget = next.id;
    if (following !== null) following = next.id;
    centerOn(next.x, next.y);
    announce(`Gnome ${next.id + 1}, ${skillName(next.state)}${PERMANENT.filter(s => next[s]).map(s => `, ${skillName(s)}`).join('')}.`);
  }
  if (event.key === 'Enter') { event.preventDefault(); assign(keyboardTarget); }
});

// The map shows the whole level; click or drag it to move the view.
minimap.addEventListener('pointerdown', event => {
  minimap.setPointerCapture(event.pointerId);
  const move = e => {
    const rect = minimap.getBoundingClientRect();
    following = null;
    centerOn((e.clientX - rect.left) / rect.width * game.width, (e.clientY - rect.top) / rect.height * game.height);
  };
  move(event);
  minimap.onpointermove = move;
  minimap.onpointerup = () => { minimap.onpointermove = null; };
});

$('start').onclick = () => {
  if (game.status === 'ready') { game.start(); $('briefing').hidden = true; canvas.focus({ preventScroll: true }); }
  else if (game.status === 'won' && levelIndex === LEVELS.length - 1) levelMenu();
  else loadLevel(game.status === 'won' ? levelIndex + 1 : levelIndex);
  updateUI();
};
$('pause').onclick = () => { if (game.status === 'running') { paused = !paused; updateUI(); } };
function tick() {
  if (game.status !== 'running') return;
  playback?.drive(game);
  game.update();
}
$('step').onclick = () => {
  if (game.status !== 'running') return;
  paused = true; accumulator = 0; tick(); updateUI();
};
$('speed').onclick = () => {
  const speeds = demo || watching ? [1, 3, 8, .5] : [1, 3, .5];
  speed = speeds[(speeds.indexOf(speed) + 1) % speeds.length] ?? 1;
  updateUI();
};
$('direction').onchange = () => { keyboardTarget = null; hovered = null; };
$('share').onclick = async () => {
  try { await navigator.clipboard.writeText(location.href); announce('Level link copied.'); $('share').textContent = 'Link copied ✓'; }
  catch { announce('Copy the address bar to share this level.'); $('share').textContent = 'Copy address bar'; }
};
$('fullscreen').hidden = !document.fullscreenEnabled;
$('fullscreen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.querySelector('.app').requestFullscreen();
  } catch { announce('Full screen is unavailable. The game still works in this window.'); }
};
document.addEventListener('fullscreenchange', () => {
  $('fullscreen').setAttribute('aria-pressed', String(!!document.fullscreenElement));
  $('fullscreen').textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen ⛶';
  pointer = null;
});
// Keep the same spot in the middle of the view when the window changes size.
new ResizeObserver(() => {
  if (!game) return;
  const s = parseFloat(canvas.style.width) / game.width || scale();
  const x = (viewport.scrollLeft + viewport.clientWidth / 2) / s, y = (viewport.scrollTop + viewport.clientHeight / 2) / s;
  layout(); centerOn(x, y);
}).observe(stage);
$('follow').onclick = () => {
  following = following === null ? (game.lemmings.find(w => w.id === keyboardTarget && w.alive) || game.lemmings.find(w => w.alive))?.id ?? null : null;
  pointer = null; updateUI();
};
$('zoom').onclick = () => {
  const target = game.lemmings.find(w => w.id === hovered && w.alive);
  const s = scale();
  const [x, y] = target ? [target.x, target.y] : [(viewport.scrollLeft + viewport.clientWidth / 2) / s, (viewport.scrollTop + viewport.clientHeight / 2) / s];
  zoom = zoom === 1 ? 1.5 : 1;
  pointer = null; layout(); centerOn(x, y); updateUI();
};
$('restart').onclick = restart;
$('replay').onclick = () => loadLevel(levelIndex, { entry: lastResult, label: 'Your last attempt' });
$('scores').onclick = scoresDialog;
$('replay-exit').onclick = () => loadLevel(levelIndex);
// Seeking re-simulates from the first tick; the engine is deterministic and fast.
$('scrub').oninput = () => {
  const target = Number($('scrub').value);
  game = new Game(game.level);
  playback = new Playback(watching.entry.inputs);
  game.start();
  while (game.tick < target && game.status === 'running') tick();
  game.events.length = 0;
  renderer.reset(game, levelIndex);
  paused = true; resultShown = false; following = null;
  updateUI();
};
$('nuke').onclick = () => confirmAction('End this attempt?', 'Stop releasing gnomes and explode those still outside. Already rescued gnomes are safe. If you met the rescue goal, this still completes the level.', 'Nuke remaining', () => { game.nuke(); paused = false; updateUI(); });
$('release').oninput = event => {
  game.setReleaseRate(event.target.valueAsNumber);
  $('release-value').textContent = event.target.value;
};
$('levels-button').onclick = levelMenu;
$('help-button').onclick = help;
$('close-modal').onclick = () => modal.close();
modal.addEventListener('click', event => { if (event.target === modal && (event.offsetX < 0 || event.offsetX > modal.clientWidth || event.offsetY < 0 || event.offsetY > modal.clientHeight)) modal.close(); });
$('sound').onclick = async () => {
  try {
    audio ||= new AudioContext();
    soundscape ||= new Soundscape(audio);
    soundscape.volume = Number($('music-volume').value) / 100;
    await audio.resume(); sound = !sound;
    soundscape.effects.gain.value = sound ? Number($('effects-volume').value) / 100 : 0;
    $('sound').textContent = sound ? 'Sound on' : 'Sound off';
    $('sound').setAttribute('aria-pressed', String(sound));
    $('sound').setAttribute('aria-label', sound ? 'Turn sound off' : 'Turn sound on');
    tone('assign');
  } catch { announce('Sound is unavailable in this browser. The game still works.'); }
};
$('music-volume').oninput = event => { if (soundscape) soundscape.volume = Number(event.target.value) / 100; };
$('effects-volume').oninput = event => { if (soundscape && sound) soundscape.effects.gain.value = Number(event.target.value) / 100; };
for (const id of ['music-volume', 'effects-volume']) {
  try {
    const stored = localStorage.getItem(`lemmings-${id}`), value = Number(stored);
    if (stored !== null && Number.isFinite(value) && value >= 0 && value <= 100) $(id).value = value;
  } catch { /* Audio preferences are optional. */ }
  $(id).addEventListener('input', () => {
    try { localStorage.setItem(`lemmings-${id}`, $(id).value); } catch { /* Storage is optional. */ }
  });
}
const SCROLL_KEYS = { w: [0, -1], a: [-1, 0], s: [0, 1], d: [1, 0] };
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !modal.open && game.status === 'running') {
    paused = true; accumulator = 0; updateUI(); announce('Paused. Take your time.'); return;
  }
  if (modal.open || event.ctrlKey || event.metaKey || event.altKey || event.target.matches('input, select, a')) return;
  const key = event.key.toLowerCase();
  if (SCROLL_KEYS[key]) {
    // A tap nudges the view; holding the key keeps scrolling every frame.
    if (!held.has(key)) { viewport.scrollLeft += SCROLL_KEYS[key][0] * 40; viewport.scrollTop += SCROLL_KEYS[key][1] * 40; }
    held.add(key); following = null; return;
  }
  if (event.repeat) return;
  if (/^Digit[1-8]$/.test(event.code)) chooseSkill(SKILLS[Number(event.code.slice(-1)) - 1 + (event.shiftKey ? 8 : 0)].id);
  if (event.code === 'Space' && !event.target.matches('button')) { event.preventDefault(); $('pause').click(); }
  if (key === 'f') $('speed').click();
  if (key === '.') $('step').click();
  if (key === 'r') restart();
  if (key === 'h') help();
  if (key === 'l') levelMenu();
});
document.addEventListener('keyup', event => held.delete(event.key.toLowerCase()));
addEventListener('blur', () => held.clear());
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.status === 'running') { paused = true; updateUI(); }
  if (audio) {
    if (document.hidden) {
      soundscape.music.gain.value = 0;
      audio.suspend().catch(() => {});
    } else if (sound) audio.resume().catch(() => announce('Tap Sound to resume audio.'));
  }
  accumulator = 0; lastTime = 0; held.clear();
});

// Held W A S D keys, or the pointer resting near an edge of the field, scroll the view.
function scrollView(delta) {
  let dx = 0, dy = 0;
  for (const key of held) { dx += SCROLL_KEYS[key][0]; dy += SCROLL_KEYS[key][1]; }
  if (pointer && following === null && !modal.open) {
    const r = viewport.getBoundingClientRect(), edge = 28;
    if (pointer.x - r.left < edge) dx--; else if (r.right - pointer.x < edge) dx++;
    if (pointer.y - r.top < edge) dy--; else if (r.bottom - pointer.y < edge) dy++;
  }
  viewport.scrollLeft += Math.sign(dx) * delta * .7;
  viewport.scrollTop += Math.sign(dy) * delta * .7;
}

function drawMap() {
  if (mapBar.hidden) return;
  const c = minimap.getContext('2d'), k = minimap.width / game.width, s = scale();
  c.fillStyle = '#19192e'; c.fillRect(0, 0, minimap.width, minimap.height);
  c.drawImage(renderer.ground, 0, 0, minimap.width, minimap.height);
  c.fillStyle = '#3f8fc0';
  for (const [x, y, width, height] of game.level.water || []) c.fillRect(x * k, y * k, width * k, height * k);
  c.fillStyle = '#e27ad8'; c.fillRect(game.level.exit[0] * k - 3, game.level.exit[1] * k - 6, 6, 6);
  c.fillStyle = '#c5f394';
  for (const w of game.lemmings) if (w.alive) c.fillRect(w.x * k - 1, w.y * k - 4, 2, 4);
  c.strokeStyle = '#f3f6ba'; c.lineWidth = 1;
  c.strokeRect(viewport.scrollLeft / s * k + .5, viewport.scrollTop / s * k + .5, viewport.clientWidth / s * k - 1, viewport.clientHeight / s * k - 1);
}

function frame(now) {
  const delta = lastTime ? Math.min(100, now - lastTime) : 0;
  lastTime = now;
  const active = game.status === 'running' && !paused && !modal.open && !document.hidden;
  soundscape?.update(active && sound && $('music-enabled').checked, ($('track').value === 'auto' ? game.level.chapter - 1 : Number($('track').value)) * 8);
  if (active) {
    accumulator += delta * speed;
    while (accumulator >= 1000 / TICK_RATE) { tick(); accumulator -= 1000 / TICK_RATE; }
  } else accumulator = 0;
  scrollView(delta);
  if (intermission > 0 && !modal.open && !document.hidden) {
    intermission -= delta;
    if (intermission <= 0) loadLevel((levelIndex + 1) % LEVELS.length);
  }
  for (const event of game.events.splice(0)) {
    renderer.effect(event); tone(event.type === 'lost' && event.x === undefined ? 'defeat' : event.type, event);
    if ((demo || watching) && event.type === 'assign') {
      selected = event.skill;
      keyboardTarget = event.id;
      const text = `${(game.tick / TICK_RATE).toFixed(1)}s · #${event.id + 1} · ${skillName(event.skill)}`;
      $(demo ? 'tour-action' : 'replay-info').textContent = demo ? text : `${watching.label} · ${text}`;
    }
    if (event.type === 'switch') announce('Pressure switch activated. A gate is now open.');
    if (event.type === 'warning') announce(`${event.remaining} seconds remaining.`);
    if (event.type === 'crystal') announce(`Crystal collected. ${game.crystals.size} found.${game.exitOpen ? ' Home is unlocked.' : ' Find the remaining crystals.'}`);
    if (event.type === 'save') announce(`${game.saved} of ${game.level.need} needed rescued.`);
  }
  if (['won', 'lost'].includes(game.status) && !resultShown) results();
  const tracked = game.lemmings.find(w => w.id === following && w.alive);
  if (tracked) centerOn(tracked.x, tracked.y);
  else following = null;
  hovered = pointer ? nearest(...toWorld(pointer.x, pointer.y)) : keyboardTarget;
  const target = game.lemmings.find(w => w.id === hovered && targetable(w));
  if (!target) hovered = null;
  $('target-status').textContent = target ? `#${target.id + 1} ${target.dir > 0 ? '→' : '←'} ${skillName(target.state)}${PERMANENT.filter(s => target[s]).map(s => ` · ${skillName(s)}`).join('')}` : 'Point at a gnome to inspect it.';
  renderer.draw(game, hovered, active);
  drawMap();
  // DOM values only change at simulation cadence, not for every painted frame.
  if (frame.lastTick !== game.tick) { updateUI(); frame.lastTick = game.tick; }
  requestAnimationFrame(frame);
}

if (demo) {
  document.body.classList.add('demo');
  $('tour').hidden = false;
  $('levels-button').hidden = true;
  canvas.setAttribute('aria-label', 'Demo playfield. Arrow keys inspect gnomes. Space pauses playback.');
  LEVELS.forEach((level, i) => $('tour-level').add(new Option(`${pad(i + 1)} · ${level.name}`, i)));
  $('tour-level').onchange = () => loadLevel(Number($('tour-level').value));
  $('tour-next').onclick = () => loadLevel((levelIndex + 1) % LEVELS.length);
}
const linked = Number(params.get('level')) - 1;
let initial = 0;
try {
  const stored = LEVELS.findIndex(level => level.id === localStorage.getItem('gnomes-v2-last-level'));
  if (!demo && stored >= 0) initial = stored;
} catch { /* Storage is optional. */ }
loadLevel(Number.isInteger(linked) && LEVELS[linked] ? linked : initial);
requestAnimationFrame(frame);
