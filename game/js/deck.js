// One Beat Ahead — deck construction.
//
// The deck is 44 cards, built from data so the rules and the AI read the
// same table the renderer draws:
//   * four suits (spade, heart, diamond, club) at printed values 1-6
//   * six RAW stones, printed 7, wild: a Raw counts 7 only while its owner
//     has a Bolt in play, otherwise it counts 0
//   * four BOLTs, printed 2: playing one adds a +1 token to your lower pile
//   * three BANKER notes, printed 4, plain and reliable
//   * two TIPSY cards, printed 5: at the start of your next turn your
//     lowest hand card slides to the bottom of your deck
//   * one CROWN, printed 6: at scoring, +1 to your higher pile
//   * one STEWARD, printed 1: while he sits in your hand, your Stack may
//     also pull him forward — he returns to your hand if he is ever in
//     the top two you reorder (you never lose your jeweler)
//
// Each pile has two home suits: CUT takes spades and diamonds at full
// value, SET takes hearts and clubs. A card played off its home pile
// counts half its printed value, rounded down.

'use strict';

const SUITS = {
  spade:   { glyph: '♠', name: 'SPADE',   pile: 'cut' },
  diamond: { glyph: '◆', name: 'DIAMOND', pile: 'cut' },
  heart:   { glyph: '♥', name: 'HEART',   pile: 'set' },
  club:    { glyph: '♣', name: 'CLUB',    pile: 'set' },
};

let cardSeq = 0;
function makeCard(suit, value, kind) {
  cardSeq += 1;
  return { id: 'c' + cardSeq, suit: suit, value: value, kind: kind || 'plain' };
}

function buildDeck() {
  const cards = [];
  for (const suit of Object.keys(SUITS)) {
    for (let v = 1; v <= 6; v += 1) cards.push(makeCard(suit, v, 'plain'));
  }
  for (let i = 0; i < 6; i += 1) cards.push(makeCard('spade', 7, 'raw'));
  for (let i = 0; i < 4; i += 1) cards.push(makeCard('diamond', 2, 'bolt'));
  for (let i = 0; i < 3; i += 1) cards.push(makeCard('club', 4, 'banker'));
  for (let i = 0; i < 2; i += 1) cards.push(makeCard('heart', 5, 'tipsy'));
  cards.push(makeCard('heart', 6, 'crown'));
  cards.push(makeCard('diamond', 1, 'steward'));
  return cards; // 24 + 6 + 4 + 3 + 2 + 1 + 1 = 41
}

// Three extra plain stones round the deck to 44 so both personal decks
// hold 17 after the deal.
function buildFullDeck() {
  const cards = buildDeck();
  cards.push(makeCard('club', 3, 'plain'));
  cards.push(makeCard('spade', 4, 'plain'));
  cards.push(makeCard('heart', 2, 'plain'));
  return cards;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(cards, rand) {
  const out = cards.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
  }
  return out;
}

// The value a card contributes on a pile, before Bolt tokens and the Crown.
// Raw stones are wild: full 7 on either pile while a Bolt is in play for
// their owner, a dead 0 without one. Off-home cards count half, floored.
function effectiveValue(card, pile, ownerHasBolt) {
  if (card.kind === 'raw') return ownerHasBolt ? 7 : 0;
  if (SUITS[card.suit].pile === pile) return card.value;
  return Math.floor(card.value / 2);
}

function isOnSuit(card, pile) {
  return card.kind === 'raw' || SUITS[card.suit].pile === pile;
}

function cardLabel(card) {
  if (card.kind === 'raw') return 'RAW STONE';
  if (card.kind === 'bolt') return 'BOLT +1';
  if (card.kind === 'banker') return 'BANKER NOTE';
  if (card.kind === 'tipsy') return 'TIPSY';
  if (card.kind === 'crown') return 'CROWN +1';
  if (card.kind === 'steward') return 'STEWARD';
  return SUITS[card.suit].name;
}
