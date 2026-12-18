// Lantern Duels controller: screens, input, turn flow, screenshots.
// Click a card, then a glowing lane. Tricks resolve at once.
// Keys: 1-7 select a card, A/S/D pick a lane, Enter ends the turn.
import { SUITS } from './cards.js';
import { newMatch, playCard, endPlayerTurn, runKeeperTurn, mulligan, instantiate } from './engine.js';
import { el, cardElement, heroElement, laneElement, floaty } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || Math.floor(Math.random() * 1e9));
const shot = params.get('shot');
let difficulty = params.get('diff') || 'bright';
let state = null;
let screen = 'title'; // title | battle | over
let hint = '';
let busy = false;

const app = document.getElementById('app');

function startMatch(keeperIndex = 0, score = 0, wins = 0) {
  state = newMatch({ seed: seed + keeperIndex * 7919 + wins * 104729, keeperIndex, difficulty, score, wins });
  screen = 'battle';
  hint = 'Pick a card, then a glowing lane. Same-suit chains grant +attack and score.';
  render(true);
}

function selectedCard() {
  return state?.player.hand.find((c) => c.uid === state.selected) || null;
}

function anchorFor(event) {
  if (event.uid) {
    const node = document.querySelector(`[data-uid="${event.uid}"]`);
    if (node) return node;
  }
  if (event.who) return document.getElementById(`hero-${event.who}`);
  return null;
}

function showEvents(events) {
  for (const event of events) {
    if (event.type === 'strike') sfx.strike();
    if (event.type === 'heroHit' || event.type === 'hit') sfx.hurt();
    if (event.type === 'heal') sfx.heal();
    if (event.type === 'combo') sfx.combo();
    if (['hit', 'heroHit', 'heal', 'ward', 'combo', 'surge', 'death'].includes(event.type)) {
      floaty(event.text, anchorFor(event), event.type === 'heal' || event.type === 'combo' ? 'good' : 'bad');
    }
  }
}

function afterAction(events) {
  render();
  showEvents(events);
  if (state.winner) {
    setTimeout(() => { screen = 'over'; state.winner === 'player' ? sfx.win() : sfx.lose(); render(); }, 900);
  }
}

function chooseCard(card) {
  if (busy || state.phase !== 'play') return;
  if (card.cost > state.player.energy) {
    hint = `${card.name} costs ${card.cost}; you have ${state.player.energy} energy.`;
    sfx.error(); render(); return;
  }
  if (card.kind === 'trick') {
    const res = playCard(state, 'player', card.uid);
    if (res.ok) { sfx.trick(); hint = `${card.name} resolves.`; afterAction(res.events); }
    return;
  }
  state.selected = state.selected === card.uid ? null : card.uid;
  hint = state.selected ? `Now choose a lane for ${card.name} (A / S / D).` : 'Pick a card.';
  sfx.select();
  render();
}

function chooseLane(lane) {
  const card = selectedCard();
  if (!card || busy) return;
  const res = playCard(state, 'player', card.uid, lane);
  if (!res.ok) { hint = res.why; sfx.error(); render(); return; }
  state.selected = null;
  sfx.play();
  hint = state.player.energy > 0 ? 'Play more, or end your turn to strike.' : 'Out of energy — end your turn to strike.';
  afterAction(res.events);
}

function endTurn() {
  if (busy || state.phase !== 'play' || state.winner) return;
  busy = true;
  hint = 'Your lanterns strike…';
  const events = endPlayerTurn(state);
  afterAction(events);
  if (state.winner) { busy = false; return; }
  setTimeout(() => {
    hint = `${state.keeper.name} answers…`;
    render();
    setTimeout(() => {
      const foeEvents = runKeeperTurn(state);
      busy = false;
      hint = state.winner ? '' : `Dawn ${state.turn}: draw done, energy refilled. Your move.`;
      afterAction(foeEvents);
    }, 650);
  }, 800);
}

function hud() {
  const bar = el('header', 'hud');
  const brand = el('div', 'brand', '🏮 LANTERN DUELS');
  brand.append(el('small', '', 'A THREE-LANE CARD DUEL'));
  bar.append(brand, el('span', 'spacer'));
  if (state) {
    bar.append(
      pill('Score', state.score),
      pill('Wins', state.wins),
      pill('Duel', `${state.keeperIndex + 1} / 4`),
      pill('Best chain', `x${Math.max(1, state.bestCombo)}`),
    );
  }
  const mute = el('button', 'icon-btn', isMuted() ? '🔇 Sound off' : '🔊 Sound on');
  mute.addEventListener('click', () => { setMuted(!isMuted()); render(); });
  const help = el('button', 'icon-btn', '? How to play');
  help.addEventListener('click', () => { screen = 'title'; render(); });
  bar.append(mute, help);
  return bar;
}
function pill(label, value) {
  const node = el('span', 'pill');
  node.append(document.createTextNode(`${label} `), el('b', '', String(value)));
  return node;
}

function battleScreen(dealt = false) {
  const root = el('main');
  root.append(hud());

  const foeHand = el('div', 'foe-hand');
  for (let i = 0; i < state.foe.hand.length; i++) foeHand.append(el('div', 'mini-back', '🏮'));
  root.append(foeHand);
  root.append(heroElement(state, 'foe'));

  const table = el('section', 'table');
  const lanes = el('div', 'lanes');
  const sel = selectedCard();
  for (let lane = 0; lane < 3; lane++) lanes.append(laneElement(state, lane, sel, chooseLane));
  table.append(lanes);
  root.append(table);
  root.append(heroElement(state, 'player'));

  const zone = el('section', 'hand-zone');
  const hand = el('div', 'hand');
  state.player.hand.forEach((card, i) => {
    const node = cardElement(card);
    if (dealt) { node.classList.add('dealt'); node.style.animationDelay = `${i * 90}ms`; }
    if (card.cost > state.player.energy) node.classList.add('unaffordable');
    if (state.selected === card.uid) node.classList.add('selected');
    node.setAttribute('role', 'button');
    node.tabIndex = 0;
    node.title = `Key ${i + 1}`;
    node.addEventListener('click', () => chooseCard(card));
    node.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') chooseCard(card); });
    hand.append(node);
  });
  if (state.player.hand.length === 0) hand.append(el('p', '', 'Hand empty — end your turn to draw at dawn.'));
  zone.append(hand);

  const controls = el('div', 'controls');
  const end = el('button', 'big-btn', state.phase === 'play' ? '⚔ End turn & strike' : 'Keeper is moving…');
  end.disabled = busy || state.phase !== 'play' || !!state.winner;
  end.addEventListener('click', endTurn);
  const mull = el('button', 'small-btn', '↻ Mulligan opening hand');
  mull.disabled = state.mulliganUsed || state.turn !== 1 || state.phase !== 'play';
  mull.addEventListener('click', () => { if (mulligan(state)) { sfx.trick(); hint = 'Fresh hand drawn.'; render(true); } });
  const restart = el('button', 'small-btn', 'Restart duel (R)');
  restart.addEventListener('click', () => startMatch(state.keeperIndex, state.score - 0, state.wins));
  const combo = el('div', 'combo-meter',
    state.combo >= 2 ? `🔥 Suit chain x${state.combo} this turn!` : '');
  controls.append(end, mull, restart, combo, el('div', 'hint', hint));
  zone.append(controls);
  root.append(zone);

  const logBox = el('section', 'log');
  for (const line of state.log.slice(0, 6)) logBox.append(el('div', '', line));
  root.append(logBox);
  return root;
}

function titleScreen() {
  const overlay = el('div', 'overlay');
  const panel = el('div', 'panel');
  panel.append(
    el('div', 'big-lanterns', '🏮🏮🏮'),
    el('h1', '', 'LANTERN DUELS'),
    el('p', '', 'Out-duel the four Lantern Keepers in a three-lane card battle. Every card you play is a decision: block a lane, race the open one, or chain a suit for bonus attack and score.'),
  );
  const legend = el('div', 'suit-legend');
  for (const suit of Object.values(SUITS)) {
    const chip = el('span', 'suit-chip', `${suit.glyph} ${suit.name} — ${suit.verb}`);
    chip.style.background = `linear-gradient(120deg, ${suit.color}, ${suit.deep})`;
    legend.append(chip);
  }
  panel.append(legend);
  const rules = el('ul', 'rules');
  for (const line of [
    '🃏 Click a card, then a glowing lane. Tricks (✦) resolve at once. Keys 1–7 + A/S/D work too.',
    '⚔ End your turn and your lane cards strike: the card facing them, or the keeper if the lane is open.',
    '◆ Energy refills and grows each dawn (3 → 8). You draw a card every dawn; empty decks cause fatigue.',
    '🔥 Play two or more cards of one suit in a turn: each chained card gains +1 attack and scores.',
    '🏮 Beat a keeper to face the next, stronger one. Score carries through all four duels.',
  ]) rules.append(el('li', '', line));
  panel.append(rules);

  const diffs = el('div', 'diff-row');
  for (const [id, name, sub] of [
    ['calm', '🕯 Calm', 'gentler keepers'],
    ['bright', '🏮 Bright', 'the intended duel'],
    ['blazing', '🔥 Blazing', 'tougher, chain-hunting AI'],
  ]) {
    const btn = el('button', `diff-btn${difficulty === id ? ' chosen' : ''}`, name);
    btn.append(el('small', '', sub));
    btn.addEventListener('click', () => { difficulty = id; render(); });
    diffs.append(btn);
  }
  panel.append(diffs);
  const start = el('button', 'big-btn', state && screen === 'title' && state.turn > 0 ? '▶ Start a fresh run' : '▶ Light the lanterns — play');
  start.style.minWidth = '280px';
  start.addEventListener('click', () => startMatch(0, 0, 0));
  panel.append(start, el('p', '', 'Mouse, touch and keyboard. No account, no network — just cards.'));
  overlay.append(panel);
  return overlay;
}

function overScreen() {
  const won = state.winner === 'player';
  const overlay = el('div', 'overlay');
  const panel = el('div', 'panel');
  panel.append(
    el('div', 'big-lanterns', won ? '🏮✨🏮' : '🌑🏮🌑'),
    el('h2', '', won ? 'VICTORY — the keeper bows' : 'DEFEAT — your lanterns fade'),
    el('p', '', won
      ? `${state.keeper.name} lowers their lanterns. ${state.keeperIndex < 3 ? 'A stronger keeper is already lighting theirs…' : 'You have out-duelled all four keepers. The night market is yours.'}`
      : `${state.keeper.name} keeps the night this time. Re-read their lanes: block the big attacker, race the open lane, chain your suits.`),
    el('p', 'score-line', `Score ${state.score} · Wins ${state.wins + (won ? 1 : 0)} · Damage dealt ${state.damageDealt} · Best chain x${Math.max(1, state.bestCombo)} · Dawns ${state.turn}`),
  );
  const row = el('div', 'diff-row');
  if (won && state.keeperIndex < 3) {
    const next = el('button', 'big-btn', `▶ Face keeper ${state.keeperIndex + 2}`);
    next.addEventListener('click', () => startMatch(state.keeperIndex + 1, state.score, state.wins + 1));
    row.append(next);
  }
  const again = el('button', 'big-btn', won ? '↻ New run' : '↻ Retry this keeper');
  again.addEventListener('click', () => won
    ? startMatch(0, 0, 0)
    : startMatch(state.keeperIndex, state.score, state.wins));
  const menu = el('button', 'small-btn', 'Title screen');
  menu.addEventListener('click', () => { screen = 'title'; render(); });
  row.append(again, menu);
  panel.append(row);
  overlay.append(panel);
  return overlay;
}

function render(dealt = false) {
  app.replaceChildren();
  if (screen === 'title' || !state) {
    if (state) app.append(battleScreen());
    app.append(titleScreen());
  } else if (screen === 'over') {
    app.append(battleScreen(), overScreen());
  } else {
    app.append(battleScreen(dealt));
  }
}

document.addEventListener('keydown', (e) => {
  if (screen !== 'battle' || !state) {
    if (e.key === 'Enter' && screen === 'title') startMatch(0, 0, 0);
    return;
  }
  const num = Number(e.key);
  if (num >= 1 && num <= 7 && state.player.hand[num - 1]) chooseCard(state.player.hand[num - 1]);
  else if (e.key === 'a' || e.key === 'A') chooseLane(0);
  else if (e.key === 's' || e.key === 'S') chooseLane(1);
  else if (e.key === 'd' || e.key === 'D') chooseLane(2);
  else if (e.key === 'Enter') endTurn();
  else if (e.key === 'r' || e.key === 'R') startMatch(state.keeperIndex, state.score, state.wins);
});

// Deterministic screenshot states (?shot=battle|title|win|loss&seed=N):
// real game states rendered by the real code, arranged to show the
// table, both hands, readable cards, score and the end screens.
function arrangeShot() {
  if (shot === 'title') { state = null; screen = 'title'; render(); return; }
  startMatch(shot === 'win' ? 1 : 0, shot === 'battle' ? 1240 : 2680, shot === 'battle' ? 1 : 2);
  const put = (who, lane, id, hpDelta = 0) => {
    const card = instantiate(id);
    card.hp += hpDelta;
    state[who].lanes[lane] = card;
  };
  put('foe', 0, 'kiln-brute', -1);
  put('foe', 1, 'reef-guard');
  put('player', 0, 'bramble-fox');
  put('player', 1, 'mist-dancer', -1);
  put('player', 2, 'comet-rider');
  state.turn = 4;
  state.player.hp = 17; state.foe.hp = shot === 'loss' ? 13 : 11;
  state.player.energy = 5; state.player.maxEnergy = 6;
  state.foe.energy = 2; state.foe.maxEnergy = 6;
  state.bestCombo = 3; state.combo = 2; state.damageDealt = 15;
  state.log = [
    'Comet Rider strikes through lane 3 for 2.',
    'Ember chain x2! Cinder Imp gains +1 attack.',
    'Keeper plays Reef Guard in lane 2 — its ward is up.',
    'Dawn 4: energy rises to 6.',
  ];
  hint = 'Lane 3 is open: end your turn and Comet Rider hits the keeper.';
  if (shot === 'win' || shot === 'loss') {
    state.winner = shot === 'win' ? 'player' : 'foe';
    state.phase = 'over';
    if (shot === 'win') state.foe.hp = 0; else state.player.hp = 0;
    screen = 'over';
  }
  render();
}

if (shot) arrangeShot();
else { screen = 'title'; render(); }
