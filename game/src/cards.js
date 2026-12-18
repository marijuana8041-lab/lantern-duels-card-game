// Lantern Duels card pool: four original suits, each with its own verb.
// Ember burns, Tide draws and heals, Grove grows, Star bends the rules.
export const SUITS = {
  ember: { name: 'Ember', glyph: '▲', color: '#ff7a45', deep: '#7a2410', verb: 'Burn' },
  tide:  { name: 'Tide',  glyph: '●', color: '#39c2d7', deep: '#0d4a5c', verb: 'Flow' },
  grove: { name: 'Grove', glyph: '◆', color: '#7ed957', deep: '#245c1e', verb: 'Grow' },
  star:  { name: 'Star',  glyph: '★', color: '#ffd166', deep: '#6b4e00', verb: 'Wish' },
};

// kind: 'unit' stands in a lane; 'trick' resolves at once when played.
// fx: spark = damage on play, bloom = heal hero, draw = draw cards,
//     ward = shield, surge = gain energy, blast = trick damage.
export const CARD_POOL = [
  { id: 'cinder-imp',    name: 'Cinder Imp',    suit: 'ember', kind: 'unit',  cost: 1, atk: 2, hp: 1, text: 'Spark 1: singe the enemy hero.', fx: { spark: 1 } },
  { id: 'ash-hound',     name: 'Ash Hound',     suit: 'ember', kind: 'unit',  cost: 2, atk: 3, hp: 2, text: 'Swift: strikes twice for half.', swift: true },
  { id: 'kiln-brute',    name: 'Kiln Brute',    suit: 'ember', kind: 'unit',  cost: 4, atk: 5, hp: 4, text: 'A walking furnace with opinions.' },
  { id: 'phoenix-moth',  name: 'Phoenix Moth',  suit: 'ember', kind: 'unit',  cost: 3, atk: 3, hp: 3, text: 'Spark 2 when it lands.', fx: { spark: 2 } },
  { id: 'ember-rain',    name: 'Ember Rain',    suit: 'ember', kind: 'trick', cost: 3, text: 'Deal 3 to the strongest enemy card, or 3 to the hero.', fx: { blast: 3 } },
  { id: 'flare-up',      name: 'Flare Up',      suit: 'ember', kind: 'trick', cost: 1, text: 'Gain 2 energy this turn.', fx: { surge: 2 } },

  { id: 'puddle-sprite', name: 'Puddle Sprite', suit: 'tide',  kind: 'unit',  cost: 1, atk: 1, hp: 2, text: 'Flow: draw a card.', fx: { draw: 1 } },
  { id: 'reef-guard',    name: 'Reef Guard',    suit: 'tide',  kind: 'unit',  cost: 2, atk: 1, hp: 5, text: 'Ward: soaks the first hit.', ward: true },
  { id: 'mist-dancer',   name: 'Mist Dancer',   suit: 'tide',  kind: 'unit',  cost: 3, atk: 3, hp: 3, text: 'Flow: draw a card.', fx: { draw: 1 } },
  { id: 'tide-leviathan',name: 'Tide Leviathan',suit: 'tide',  kind: 'unit',  cost: 5, atk: 6, hp: 6, text: 'The harbour bell rings itself.' },
  { id: 'second-wind',   name: 'Second Wind',   suit: 'tide',  kind: 'trick', cost: 2, text: 'Heal 5 and draw a card.', fx: { bloom: 5, draw: 1 } },
  { id: 'undertow',      name: 'Undertow',      suit: 'tide',  kind: 'trick', cost: 2, text: 'Deal 2 to the strongest enemy card, or 2 to the hero.', fx: { blast: 2 } },

  { id: 'seedling',      name: 'Seedling',      suit: 'grove', kind: 'unit',  cost: 1, atk: 1, hp: 3, text: 'Grow: +1/+1 at each dawn.', grow: true },
  { id: 'bramble-fox',   name: 'Bramble Fox',   suit: 'grove', kind: 'unit',  cost: 2, atk: 2, hp: 3, text: 'Bloom: heal your hero 2.', fx: { bloom: 2 } },
  { id: 'oak-sentinel',  name: 'Oak Sentinel',  suit: 'grove', kind: 'unit',  cost: 3, atk: 2, hp: 6, text: 'Ward. Grow: +1/+1 at each dawn.', ward: true, grow: true },
  { id: 'elder-stag',    name: 'Elder Stag',    suit: 'grove', kind: 'unit',  cost: 5, atk: 5, hp: 7, text: 'Bloom: heal your hero 4.', fx: { bloom: 4 } },
  { id: 'wild-bloom',    name: 'Wild Bloom',    suit: 'grove', kind: 'trick', cost: 2, text: 'Heal 4. Your cards in lanes gain +1 health.', fx: { bloom: 4, rally: 1 } },
  { id: 'thorn-volley',  name: 'Thorn Volley',  suit: 'grove', kind: 'trick', cost: 3, text: 'Deal 1 to every enemy card in a lane.', fx: { volley: 1 } },

  { id: 'wish-spark',    name: 'Wish Spark',    suit: 'star',  kind: 'unit',  cost: 1, atk: 2, hp: 2, text: 'Cheap, bright, gone too soon.' },
  { id: 'comet-rider',   name: 'Comet Rider',   suit: 'star',  kind: 'unit',  cost: 3, atk: 4, hp: 2, text: 'Swift: strikes twice for half.', swift: true },
  { id: 'moon-archer',   name: 'Moon Archer',   suit: 'star',  kind: 'unit',  cost: 3, atk: 3, hp: 3, text: 'Spark 1: singe the enemy hero.', fx: { spark: 1 } },
  { id: 'aurora-dragon', name: 'Aurora Dragon', suit: 'star',  kind: 'unit',  cost: 6, atk: 7, hp: 7, text: 'Ward. The sky, briefly, is a card.', ward: true },
  { id: 'shooting-star', name: 'Shooting Star', suit: 'star',  kind: 'trick', cost: 4, text: 'Deal 5 to the strongest enemy card, or 4 to the hero.', fx: { blast: 5, blastFace: 4 } },
  { id: 'lucky-eclipse', name: 'Lucky Eclipse', suit: 'star',  kind: 'trick', cost: 2, text: 'Draw 2 cards.', fx: { draw: 2 } },
];

export const KEEPERS = [
  { name: 'Wick, the First Keeper', title: 'Keeper of the Low Lanterns', hp: 22, bonus: 0, hue: '#ffb454' },
  { name: 'Sable Marrow',           title: 'Keeper of the Drowned Stair', hp: 26, bonus: 1, hue: '#39c2d7' },
  { name: 'Mother Bramble',         title: 'Keeper of the Root Chapel', hp: 30, bonus: 1, hue: '#7ed957' },
  { name: 'The Ninth Comet',        title: 'Keeper of the Last Window', hp: 34, bonus: 2, hue: '#ffd166' },
];

export function cardById(id) {
  return CARD_POOL.find((c) => c.id === id);
}

// A 26-card deck: two copies of the cheap cards, one of the dear ones,
// so early turns always offer a real choice and late turns spike.
export function buildDeck(rng) {
  const deck = [];
  for (const card of CARD_POOL) {
    deck.push(card.id);
    if (card.cost <= 3) deck.push(card.id);
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
