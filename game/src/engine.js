// Lantern Duels engine: pure match state and rules, no DOM.
// Three lanes, one card per side per lane. Play cards with energy,
// end your turn and your lane cards strike what faces them (or the
// enemy hero when the lane is open). Then the keeper answers.
import { buildDeck, cardById, KEEPERS } from './cards.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

let uid = 1;
export function instantiate(id) {
  const base = cardById(id);
  return { ...base, uid: uid++, maxHp: base.hp ?? 0, wardUp: !!base.ward, justPlayed: true };
}

function side(hp) {
  return { hp, maxHp: hp, energy: 0, maxEnergy: 0, deck: [], hand: [], lanes: [null, null, null], fatigue: 0 };
}

export function newMatch({ seed = 1, keeperIndex = 0, difficulty = 'bright', score = 0, wins = 0 } = {}) {
  const rng = makeRng(seed);
  const keeper = KEEPERS[Math.min(keeperIndex, KEEPERS.length - 1)];
  const diffHp = difficulty === 'calm' ? -4 : difficulty === 'blazing' ? 4 : 0;
  const player = side(24);
  const foe = side(Math.max(14, keeper.hp + diffHp));
  player.deck = buildDeck(rng);
  foe.deck = buildDeck(rng);
  const state = {
    rng, keeper, keeperIndex, difficulty, score, wins,
    player, foe, turn: 1, phase: 'play', // play | striking | foe | over
    selected: null, suitsPlayed: {}, combo: 0, bestCombo: 0,
    mulliganUsed: false, log: [], events: [], winner: null,
    damageDealt: 0, cardsPlayed: 0,
  };
  drawCards(state, 'player', 5);
  drawCards(state, 'foe', 5);
  startTurn(state, 'player');
  startTurn(state, 'foe');
  log(state, `${keeper.name} lights the far lanterns. Your move.`);
  return state;
}

export function log(state, text) {
  state.log.unshift(text);
  state.log = state.log.slice(0, 30);
}

export function drawCards(state, who, n) {
  const s = state[who];
  for (let i = 0; i < n; i++) {
    if (s.hand.length >= 7) { log(state, `${who === 'player' ? 'Your' : "Keeper's"} hand is full.`); return; }
    if (s.deck.length === 0) {
      s.fatigue += 1;
      s.hp -= s.fatigue;
      log(state, `Empty deck: ${s.fatigue} fatigue damage.`);
      continue;
    }
    s.hand.push(instantiate(s.deck.pop()));
  }
}

export function startTurn(state, who) {
  const s = state[who];
  s.maxEnergy = Math.min(8, 2 + state.turn + (who === 'foe' ? state.keeper.bonus : 0));
  s.energy = s.maxEnergy;
  for (const unit of s.lanes) {
    if (!unit) continue;
    unit.justPlayed = false;
    if (unit.grow) { unit.atk += 1; unit.hp += 1; unit.maxHp += 1; }
  }
}

function strongestUnit(s) {
  let best = null;
  for (const u of s.lanes) if (u && (!best || u.atk + u.hp > best.atk + best.hp)) best = u;
  return best;
}

function hurtUnit(state, owner, unit, amount, events) {
  if (amount <= 0) return;
  if (unit.wardUp) {
    unit.wardUp = false;
    events.push({ type: 'ward', who: owner, uid: unit.uid, text: 'Ward!' });
    log(state, `${unit.name}'s ward soaks the hit.`);
    return;
  }
  unit.hp -= amount;
  events.push({ type: 'hit', who: owner, uid: unit.uid, text: `-${amount}` });
  if (unit.hp <= 0) {
    const lanes = state[owner].lanes;
    const i = lanes.indexOf(unit);
    if (i >= 0) lanes[i] = null;
    events.push({ type: 'death', who: owner, uid: unit.uid, text: '✦' });
    log(state, `${unit.name} gutters out.`);
  }
}

function hurtHero(state, who, amount, events) {
  if (amount <= 0) return;
  state[who].hp -= amount;
  if (who === 'foe') state.damageDealt += amount;
  events.push({ type: 'heroHit', who, text: `-${amount}` });
}

function checkEnd(state) {
  if (state.winner) return true;
  if (state.foe.hp <= 0 && state.player.hp > 0) state.winner = 'player';
  else if (state.player.hp <= 0) state.winner = 'foe';
  if (state.winner) {
    state.phase = 'over';
    if (state.winner === 'player') {
      state.score += 500 + state.player.hp * 25 + state.bestCombo * 60 + Math.max(0, 14 - state.turn) * 40;
      log(state, `${state.keeper.name}'s lanterns go dark. You win the duel!`);
    } else {
      log(state, 'Your lanterns gutter out. The keeper keeps the night.');
    }
    return true;
  }
  return false;
}

// Play a hand card. Units need a free lane; tricks resolve at once.
// Returns {ok, events} — events drive floating text and sound.
export function playCard(state, who, uidToPlay, lane = null) {
  const events = [];
  const me = state[who];
  const them = who === 'player' ? 'foe' : 'player';
  const idx = me.hand.findIndex((c) => c.uid === uidToPlay);
  if (idx < 0) return { ok: false, why: 'That card is gone.', events };
  const card = me.hand[idx];
  if (card.cost > me.energy) return { ok: false, why: 'Not enough energy.', events };
  if (card.kind === 'unit' && (lane === null || me.lanes[lane])) {
    return { ok: false, why: 'Pick an open lane.', events };
  }
  me.energy -= card.cost;
  me.hand.splice(idx, 1);
  if (who === 'player') {
    state.cardsPlayed += 1;
    state.suitsPlayed[card.suit] = (state.suitsPlayed[card.suit] || 0) + 1;
    const chain = state.suitsPlayed[card.suit];
    if (chain >= 2) {
      state.combo = chain;
      state.bestCombo = Math.max(state.bestCombo, chain);
      state.score += chain * 30;
      events.push({ type: 'combo', who, text: `${card.suit} chain x${chain}! +${chain * 30}` });
      if (card.kind === 'unit') card.atk += 1;
    }
  }
  if (card.kind === 'unit') {
    me.lanes[lane] = card;
    events.push({ type: 'play', who, uid: card.uid, lane, text: card.name });
    log(state, `${who === 'player' ? 'You play' : 'Keeper plays'} ${card.name} in lane ${lane + 1}.`);
  } else {
    events.push({ type: 'trick', who, text: card.name });
    log(state, `${who === 'player' ? 'You cast' : 'Keeper casts'} ${card.name}.`);
  }
  const fx = card.fx || {};
  if (fx.spark) hurtHero(state, them, fx.spark, events);
  if (fx.bloom) { me.hp = Math.min(me.maxHp, me.hp + fx.bloom); events.push({ type: 'heal', who, text: `+${fx.bloom}` }); }
  if (fx.draw) drawCards(state, who, fx.draw);
  if (fx.surge) { me.energy += fx.surge; events.push({ type: 'surge', who, text: `+${fx.surge} energy` }); }
  if (fx.rally) for (const u of me.lanes) if (u) { u.hp += fx.rally; u.maxHp += fx.rally; }
  if (fx.volley) for (const u of [...state[them].lanes]) if (u) hurtUnit(state, them, u, fx.volley, events);
  if (fx.blast) {
    const target = strongestUnit(state[them]);
    if (target) hurtUnit(state, them, target, fx.blast, events);
    else hurtHero(state, them, fx.blastFace ?? fx.blast, events);
  }
  checkEnd(state);
  return { ok: true, events };
}

// One side's lane cards strike. Swift cards strike twice for half
// (rounded up), which is strong into wards and open lanes alike.
export function strikePhase(state, who) {
  const events = [];
  const me = state[who];
  const them = who === 'player' ? 'foe' : 'player';
  for (let lane = 0; lane < 3; lane++) {
    const unit = me.lanes[lane];
    if (!unit || state.winner) continue;
    const hits = unit.swift ? [Math.ceil(unit.atk / 2), Math.ceil(unit.atk / 2)] : [unit.atk];
    for (const dmg of hits) {
      const defender = state[them].lanes[lane];
      events.push({ type: 'strike', who, lane, uid: unit.uid, text: `${dmg}` });
      if (defender) {
        hurtUnit(state, them, defender, dmg, events);
        if (state[them].lanes[lane] === defender) hurtUnit(state, who, unit, defender.atk, events);
      } else {
        hurtHero(state, them, dmg, events);
        log(state, `${unit.name} strikes through lane ${lane + 1} for ${dmg}.`);
      }
      if (!me.lanes[lane]) break;
      if (checkEnd(state)) return events;
    }
  }
  checkEnd(state);
  return events;
}

// The keeper's brain: block open lanes that threaten lethal, prefer
// efficient bodies, hold tricks until they matter, and on Blazing
// also hunt combo chains. Readable on purpose — you can counter it.
export function keeperPlan(state) {
  const foe = state.foe;
  const moves = [];
  let energy = foe.energy;
  const hand = [...foe.hand];
  const lanesTaken = foe.lanes.map((u) => !!u);
  const threat = state.player.lanes.map((u) => (u ? u.atk : 0));
  const smart = state.difficulty !== 'calm';

  const value = (card, lane) => {
    let v = card.kind === 'unit' ? card.atk * 2 + card.hp : 4;
    if (card.kind === 'unit' && lane !== null) {
      if (threat[lane] > 0 && !lanesTaken[lane]) v += threat[lane] * 1.6; // block
      if (threat[lane] === 0) v += 2; // open lane = face damage
      if (card.ward && threat[lane] >= 3) v += 3;
    }
    if (card.fx?.blast && strongestUnit(state.player)) v += 5;
    if (card.fx?.bloom && foe.hp < foe.maxHp - 3) v += 4;
    if (card.fx?.draw) v += 2;
    if (state.difficulty === 'blazing') v += (state.foeChain?.[card.suit] || 0) * 2;
    return v / (card.cost + 0.6);
  };

  for (let guard = 0; guard < 8; guard++) {
    let best = null;
    for (const card of hand) {
      if (card.cost > energy) continue;
      if (card.kind === 'trick') {
        if (smart && card.fx?.bloom && foe.hp > foe.maxHp - 3 && !card.fx.draw) continue;
        const v = value(card, null);
        if (!best || v > best.v) best = { card, lane: null, v };
      } else {
        for (let lane = 0; lane < 3; lane++) {
          if (lanesTaken[lane]) continue;
          const v = value(card, lane);
          if (!best || v > best.v) best = { card, lane, v };
        }
      }
    }
    if (!best) break;
    if (smart && best.card.kind === 'trick' && best.v < 1.1 && energy > 2) break;
    moves.push({ uid: best.card.uid, lane: best.lane });
    energy -= best.card.cost;
    hand.splice(hand.indexOf(best.card), 1);
    if (best.lane !== null) lanesTaken[best.lane] = true;
    if (best.card.fx?.surge) energy += best.card.fx.surge;
  }
  return moves;
}

export function endPlayerTurn(state) {
  const events = strikePhase(state, 'player');
  state.selected = null;
  if (!state.winner) state.phase = 'foe';
  return events;
}

export function runKeeperTurn(state) {
  const events = [];
  state.foeChain = {};
  for (const move of keeperPlan(state)) {
    const card = state.foe.hand.find((c) => c.uid === move.uid);
    if (!card) continue;
    state.foeChain[card.suit] = (state.foeChain[card.suit] || 0) + 1;
    const res = playCard(state, 'foe', move.uid, move.lane);
    events.push(...res.events);
    if (state.winner) return events;
  }
  events.push(...strikePhase(state, 'foe'));
  if (!state.winner) {
    state.turn += 1;
    state.suitsPlayed = {};
    state.combo = 0;
    drawCards(state, 'player', 1);
    drawCards(state, 'foe', 1);
    startTurn(state, 'player');
    startTurn(state, 'foe');
    state.phase = 'play';
    log(state, `Dawn ${state.turn}: energy rises to ${state.player.maxEnergy}.`);
    checkEnd(state);
  }
  return events;
}

export function mulligan(state) {
  if (state.mulliganUsed || state.phase !== 'play' || state.turn !== 1) return false;
  state.mulliganUsed = true;
  state.player.deck.push(...state.player.hand.map((c) => c.id));
  state.player.hand = [];
  // deterministic reshuffle from the match rng
  const d = state.player.deck;
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(state.rng() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  drawCards(state, 'player', 5);
  log(state, 'You shuffle your opening hand back and redraw.');
  return true;
}
