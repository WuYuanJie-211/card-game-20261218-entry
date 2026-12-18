// One Beat Ahead — rules and state.
//
// A round: both players hold 5 cards and a personal deck of 17. On your
// turn you (1) draw one card if your hand is under 5, (2) may STACK once
// per round — look at the top two cards of your deck and reorder them,
// (3) PLAY one card onto your CUT or SET pile, (4) DISCARD one card; the
// top of your discard stays face-up where your opponent can read it. A
// Tipsy card you played slides your lowest hand card to the bottom of
// your deck at the start of your next turn. Four turns a round, four
// cards on the table — every play is a real step toward or past 7.
//
// Scoring: a pile's total is the sum of its cards' effective values, plus
// Bolt tokens (+1 each, placed on your lower pile when the Bolt lands),
// plus the Crown's +1 on your higher pile. A pile scores its total when
// the total is at most 7; past 7 it scores 14 minus the total, floored at
// 0 — overshooting hurts twice. Your round score is your better pile. A
// pile totalling exactly 7 while you have a Bolt in play is a BIG SEVEN
// and wins the round outright. Ties go to the Banker in rounds 1-2 and
// to you from round 3 on. First to 3 round wins takes the match; once a
// match you may spend your lifeline to replay a round you lost.

'use strict';

const TARGET = 7;
const HAND_SIZE = 5;
const MATCH_WINS = 3;

function newPlayer(name) {
  return {
    name: name,
    hand: [],
    deck: [],
    piles: { cut: [], set: [] },
    tokens: { cut: 0, set: 0 }, // Bolt +1 tokens sitting on each pile
    discardTop: null,
    stackUsed: false,
    tipsyPending: false,
  };
}

function newMatch(seed) {
  return {
    seed: seed,
    round: 1,
    wins: { you: 0, bank: 0 },
    lifeline: true,
    first: 'you', // loser of a round leads the next one
    phase: 'title', // title | play | stack | roundEnd | matchEnd
    turn: 'you',
    step: 'pick', // pick | pile | discard
    picked: null,
    chosenPile: null,
    lastResult: null,
    message: '',
    you: newPlayer('you'),
    bank: newPlayer('bank'),
  };
}

function startRound(state, seed) {
  const rand = mulberry32(seed);
  const deck = shuffle(buildFullDeck(), rand);
  state.you = newPlayer('you');
  state.bank = newPlayer('bank');
  state.you.hand = deck.slice(0, HAND_SIZE);
  state.bank.hand = deck.slice(HAND_SIZE, HAND_SIZE * 2);
  const rest = deck.slice(HAND_SIZE * 2);
  state.you.deck = rest.slice(0, 17);
  state.bank.deck = rest.slice(17, 34);
  state.turn = state.first;
  state.step = 'pick';
  state.picked = null;
  state.chosenPile = null;
  state.phase = 'play';
  return state;
}

function playerOf(state, who) { return who === 'you' ? state.you : state.bank; }
function otherOf(who) { return who === 'you' ? 'bank' : 'you'; }

function hasBoltInPlay(player) {
  return player.piles.cut.concat(player.piles.set).some((c) => c.kind === 'bolt');
}

function pileTotal(player, pile) {
  const bolt = hasBoltInPlay(player);
  let sum = player.tokens[pile];
  for (const card of player.piles[pile]) sum += effectiveValue(card, pile, bolt);
  return sum;
}

function pileTotals(player) {
  const totals = { cut: pileTotal(player, 'cut'), set: pileTotal(player, 'set') };
  const crowned = player.piles.cut.concat(player.piles.set).some((c) => c.kind === 'crown');
  if (crowned) {
    if (totals.cut >= totals.set) totals.cut += 1; else totals.set += 1;
  }
  return totals;
}

function pileScore(total) {
  if (total <= TARGET) return total;
  return Math.max(0, 14 - total);
}

function roundScore(player) {
  const totals = pileTotals(player);
  return {
    totals: totals,
    score: Math.max(pileScore(totals.cut), pileScore(totals.set)),
    bigSeven: hasBoltInPlay(player) && (totals.cut === TARGET || totals.set === TARGET),
  };
}

// --- turn actions ---------------------------------------------------------

function beginTurn(state, who) {
  const p = playerOf(state, who);
  if (p.tipsyPending && p.hand.length > 0) {
    p.tipsyPending = false;
    let low = 0;
    for (let i = 1; i < p.hand.length; i += 1) if (p.hand[i].value < p.hand[low].value) low = i;
    const slid = p.hand.splice(low, 1)[0];
    p.deck.push(slid);
  }
  if (p.hand.length < HAND_SIZE && p.deck.length > 0) p.hand.push(p.deck.shift());
}

function stackPeek(player) {
  return player.deck.slice(0, 2);
}

function applyStack(player, swap) {
  if (player.stackUsed || player.deck.length < 2) return false;
  player.stackUsed = true;
  if (swap) {
    const tmp = player.deck[0]; player.deck[0] = player.deck[1]; player.deck[1] = tmp;
  }
  // The Steward never gets buried: if he is in the two you just handled,
  // he walks back into your hand and you draw one fewer next turn.
  const idx = player.deck.slice(0, 2).findIndex((c) => c.kind === 'steward');
  if (idx >= 0 && player.hand.length < HAND_SIZE + 1) {
    player.hand.push(player.deck.splice(idx, 1)[0]);
  }
  return true;
}

function playCard(state, who, cardId, pile) {
  const p = playerOf(state, who);
  const idx = p.hand.findIndex((c) => c.id === cardId);
  if (idx < 0) return null;
  const card = p.hand.splice(idx, 1)[0];
  p.piles[pile].push(card);
  if (card.kind === 'bolt') {
    const totals = pileTotals(p);
    const lower = totals.cut <= totals.set ? 'cut' : 'set';
    p.tokens[lower] += 1;
  }
  if (card.kind === 'tipsy') p.tipsyPending = true;
  return card;
}

function discardCard(state, who, cardId) {
  const p = playerOf(state, who);
  const idx = p.hand.findIndex((c) => c.id === cardId);
  if (idx < 0) return null;
  const card = p.hand.splice(idx, 1)[0];
  p.discardTop = card;
  return card;
}

function roundOver(state) {
  return state.you.hand.length === 0 && state.bank.hand.length === 0;
}

function settleRound(state) {
  const you = roundScore(state.you);
  const bank = roundScore(state.bank);
  let winner;
  if (you.bigSeven && !bank.bigSeven) winner = 'you';
  else if (bank.bigSeven && !you.bigSeven) winner = 'bank';
  else if (you.score !== bank.score) winner = you.score > bank.score ? 'you' : 'bank';
  else winner = state.round <= 2 ? 'bank' : 'you';
  state.wins[winner] += 1;
  state.first = otherOf(winner);
  const matchDone = state.wins[winner] >= MATCH_WINS;
  state.lastResult = {
    winner: winner,
    youScore: you.score,
    bankScore: bank.score,
    youTotals: you.totals,
    bankTotals: bank.totals,
    bigSeven: you.bigSeven || bank.bigSeven,
    bigSevenWho: you.bigSeven ? 'you' : (bank.bigSeven ? 'bank' : null),
    matchDone: matchDone,
    round: state.round,
  };
  state.phase = matchDone ? 'matchEnd' : 'roundEnd';
  return state.lastResult;
}
