// DOM rendering for Lantern Duels: heroes, lanes, hands, overlays.
import { SUITS } from './cards.js';

export const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};

export function cardElement(card, { inLane = false } = {}) {
  const suit = SUITS[card.suit];
  const node = el('div', `card${inLane ? ' in-lane' : ''}${card.wardUp ? ' warded' : ''}`);
  node.style.setProperty('--suit', suit.color);
  node.style.setProperty('--deep', suit.deep);
  node.dataset.uid = card.uid;

  const top = el('div', 'top');
  top.append(el('span', 'cost', String(card.cost)), el('h3', '', card.name));
  const art = el('div', 'art', suit.glyph);
  const keywords = [
    card.swift ? 'SWIFT' : '', card.ward ? 'WARD' : '', card.grow ? 'GROW' : '',
    card.kind === 'trick' ? 'TRICK' : '',
  ].filter(Boolean).join(' · ');
  node.append(
    top,
    el('div', 'suitline', `${suit.glyph} ${suit.name} · ${suit.verb}`),
    art,
    el('div', 'text', card.text),
  );
  if (keywords) node.append(el('div', 'keywords', keywords));
  if (card.kind === 'unit') {
    const stats = el('div', 'stats');
    const hp = el('span', `hp${card.hp < card.maxHp ? ' hurt' : ''}`, `♥ ${card.hp}`);
    stats.append(el('span', 'atk', `⚔ ${card.atk}`), hp);
    node.append(stats);
  } else {
    node.append(el('div', 'stats', '✦ trick'));
  }
  return node;
}

export function heroElement(state, who) {
  const s = state[who];
  const isFoe = who === 'foe';
  const node = el('section', `hero${isFoe ? ' foe' : ''}`);
  node.id = `hero-${who}`;
  const lantern = el('div', 'lantern', '🏮');
  lantern.style.color = isFoe ? state.keeper.hue : '#ffd166';
  const mid = el('div');
  mid.append(
    el('h2', '', isFoe ? state.keeper.name : 'You, the Lantern Duelist'),
    el('div', 'title', isFoe ? state.keeper.title : `Duel ${state.keeperIndex + 1} · Dawn ${state.turn}`),
  );
  const bar = el('div', 'hpbar');
  const fill = el('div', 'hpfill');
  fill.style.width = `${Math.max(0, (s.hp / s.maxHp) * 100)}%`;
  bar.append(fill);
  mid.append(bar);
  const nums = el('div', 'nums');
  const energyPips = '◆'.repeat(s.energy) + '◇'.repeat(Math.max(0, s.maxEnergy - s.energy));
  nums.innerHTML = '';
  const hpLine = el('div');
  hpLine.append(el('b', '', `${Math.max(0, s.hp)}`), document.createTextNode(` / ${s.maxHp} ♥`));
  nums.append(
    hpLine,
    el('div', 'energy', energyPips || '◇'),
    el('div', 'deckcount', `deck ${s.deck.length} · hand ${s.hand.length}`),
  );
  node.append(lantern, mid, nums);
  return node;
}

export function laneElement(state, lane, selectedCard, onLane) {
  const wrap = el('div', 'lane');
  wrap.append(el('div', 'lane-label', `LANE ${lane + 1}`));
  const foeUnit = state.foe.lanes[lane];
  const myUnit = state.player.lanes[lane];

  const foeSlot = el('div', `slot${foeUnit ? ' filled' : ''}`);
  if (foeUnit) foeSlot.append(cardElement(foeUnit, { inLane: true }));
  else foeSlot.textContent = 'open — strikes hit the keeper';
  wrap.append(foeSlot, el('div', 'vs', '⚔'));

  const mySlot = el('div', `slot${myUnit ? ' filled' : ''}`);
  if (myUnit) {
    mySlot.append(cardElement(myUnit, { inLane: true }));
  } else if (selectedCard && selectedCard.kind === 'unit' && state.phase === 'play') {
    mySlot.classList.add('open-target');
    mySlot.textContent = `Play ${selectedCard.name} here`;
    mySlot.setAttribute('role', 'button');
    mySlot.tabIndex = 0;
    mySlot.addEventListener('click', () => onLane(lane));
    mySlot.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') onLane(lane); });
  } else {
    mySlot.textContent = 'your open lane';
  }
  wrap.append(mySlot);
  return wrap;
}

export function floaty(text, anchor, kind = '') {
  const node = el('div', `floaty ${kind}`, text);
  let x = window.innerWidth / 2;
  let y = window.innerHeight / 3;
  if (anchor) {
    const r = anchor.getBoundingClientRect();
    x = r.left + r.width / 2;
    y = r.top + r.height / 2;
  }
  node.style.left = `${x}px`;
  node.style.top = `${y}px`;
  document.body.append(node);
  setTimeout(() => node.remove(), 1250);
}
