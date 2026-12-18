// One Beat Ahead — rendering and input.
//
// The whole table re-renders from the single state object after every
// action, so what the screenshots show is always what the rules computed.
// Mouse: click a hand card, click a pile, PLAY; then click a card to
// discard. Keyboard: 1-5 pick a card, C/T choose the pile, Enter plays
// (and confirms a discard), S opens the Stack, Esc closes it.

'use strict';

const $ = (id) => document.getElementById(id);
const GLYPH = { spade: '♠', diamond: '◆', heart: '♥', club: '♣' };

let state = newMatch(20261218);
let rand = mulberry32(987654321);
let discardMode = false;

function pipsInto(el, n) {
  el.innerHTML = '';
  for (let i = 0; i < TARGET; i += 1) {
    const pip = document.createElement('i');
    if (i < n) pip.className = 'on';
    el.appendChild(pip);
  }
}

function cardEl(card, opts) {
  const o = opts || {};
  const el = document.createElement('div');
  el.className = 'card s-' + card.suit +
    (card.kind !== 'plain' ? ' tool' : '') +
    (card.kind === 'raw' ? ' raw' : '') +
    (o.small ? ' small' : '') +
    (o.off ? ' off' : '') +
    (o.landed ? ' landed' : '');
  const pips = card.kind === 'raw' ? '✶' : GLYPH[card.suit].repeat(Math.min(card.value, 6));
  el.innerHTML =
    '<div class="corner"><div class="val">' + card.value + '</div>' +
    '<div class="suit">' + GLYPH[card.suit] + '</div></div>' +
    (card.kind === 'raw' ? '<div class="badge">WILD</div>' : '') +
    (card.kind === 'bolt' ? '<div class="badge">+1</div>' : '') +
    '<div class="face">' + pips.split('').map((g) => '<span>' + g + '</span>').join('') + '</div>' +
    (o.eff !== undefined ? '<div class="eff">=' + o.eff + '</div>' : '') +
    '<div class="cname">' + cardLabel(card) + '</div>';
  el.dataset.cardId = card.id;
  return el;
}

function backEl(small) {
  const el = document.createElement('div');
  el.className = 'card back' + (small ? ' mini-back' : ' small');
  el.innerHTML = '<div class="bignum">◆</div><div class="backword">ONE BEAT AHEAD</div>';
  return el;
}

function renderPile(player, pile, prefix) {
  const totals = pileTotals(player);
  const totalEl = $(prefix + '-total-' + pile);
  totalEl.textContent = totals[pile];
  totalEl.className = 'pile-total' + (totals[pile] === TARGET ? ' seven' : '');
  const box = $(prefix + '-pile-' + pile);
  box.classList.toggle('bust', totals[pile] > TARGET);
  const wrap = $(prefix + '-cards-' + pile);
  wrap.innerHTML = '';
  const bolt = hasBoltInPlay(player);
  player.piles[pile].forEach((card, i) => {
    const eff = effectiveValue(card, pile, bolt);
    wrap.appendChild(cardEl(card, {
      small: true,
      off: !isOnSuit(card, pile),
      eff: eff !== card.value ? eff : undefined,
      landed: i === player.piles[pile].length - 1,
    }));
  });
  for (let t = 0; t < player.tokens[pile]; t += 1) {
    const tok = document.createElement('div');
    tok.className = 'card small tool';
    tok.innerHTML = '<div class="corner"><div class="val">+1</div></div><div class="cname">BOLT TOKEN</div>';
    wrap.appendChild(tok);
  }
  return totals;
}

function needText(total) {
  if (total === TARGET) return '— on 7!';
  if (total < TARGET) return '— needs ' + (TARGET - total);
  return '— over by ' + (total - TARGET);
}

function render() {
  $('wins-you').textContent = state.wins.you;
  $('wins-bank').textContent = state.wins.bank;
  $('round-no').textContent = state.round;
  $('round-tab').classList.toggle('tense', state.round >= 3);

  const bankTotals = renderPile(state.bank, 'cut', 'bank');
  renderPile(state.bank, 'set', 'bank');
  const youTotals = renderPile(state.you, 'cut', 'you');
  renderPile(state.you, 'set', 'you');
  $('you-need-cut').textContent = needText(youTotals.cut);
  $('you-need-set').textContent = needText(youTotals.set);

  const youScore = roundScore(state.you).score;
  const bankScore = roundScore(state.bank).score;
  pipsInto($('target-pips'), youScore); // the pips fill as your score climbs to 7
  $('you-pile-cut').classList.toggle('leading', youTotals.cut >= youTotals.set && youTotals.cut > 0);
  $('you-pile-set').classList.toggle('leading', youTotals.set > youTotals.cut);
  $('bank-pile-cut').classList.toggle('leading', bankTotals.cut >= bankTotals.set && bankTotals.cut > 0);
  $('bank-pile-set').classList.toggle('leading', bankTotals.set > bankTotals.cut);

  const backs = $('bank-backs');
  backs.innerHTML = '';
  state.bank.hand.forEach(() => backs.appendChild(backEl(true)));
  $('bank-hand-label').textContent = 'BANKER HAND · ' + state.bank.hand.length + ' HIDDEN';
  const bd = $('bank-discard');
  bd.innerHTML = '';
  if (state.bank.discardTop) bd.appendChild(cardEl(state.bank.discardTop, { small: true }));
  const yd = $('you-discard');
  yd.innerHTML = '';
  if (state.you.discardTop) yd.appendChild(cardEl(state.you.discardTop, { small: true }));

  // Stack tray: one face-down card stands for your deck; the two cards
  // you may reorder only turn face-up inside the Stack dialog.
  const tray = $('tray-cards');
  tray.innerHTML = '';
  if (state.you.deck.length > 0) tray.appendChild(backEl(false));
  $('deck-count').textContent = state.you.deck.length;
  $('stack-left').textContent = state.you.stackUsed ? '0/1' : '1/1';
  $('tray-hint').textContent = state.you.stackUsed
    ? 'Stack spent for this round.'
    : 'Reorder the top two cards. Once a round.';

  $('score-line').textContent = 'YOU ' + youScore + ' · BANKER ' + bankScore;
  const boltOn = (player, pile) => player.piles[pile].some((c) => c.kind === 'bolt');
  $('you-bolt-cut').classList.toggle('hidden', !boltOn(state.you, 'cut'));
  $('you-bolt-set').classList.toggle('hidden', !boltOn(state.you, 'set'));
  $('bank-bolt-cut').classList.toggle('hidden', !boltOn(state.bank, 'cut'));
  $('bank-bolt-set').classList.toggle('hidden', !boltOn(state.bank, 'set'));

  const hand = $('hand');
  hand.innerHTML = '';
  state.you.hand.forEach((card) => {
    const el = cardEl(card, {});
    if (state.picked === card.id) el.classList.add('picked');
    el.addEventListener('click', () => pickCard(card.id));
    hand.appendChild(el);
  });

  const myTurn = state.phase === 'play' && state.turn === 'you';
  $('btn-stack').disabled = !myTurn || discardMode || state.you.stackUsed || state.you.deck.length < 2;
  $('btn-play').disabled = !myTurn || discardMode || !state.picked || !state.chosenPile;
  $('btn-discard').disabled = !myTurn || !discardMode || !state.picked;
  $('btn-discard').textContent = discardMode ? 'DISCARD PICKED' : 'DISCARD';
  $('act-hint').textContent = discardMode
    ? 'Pick a card to discard — the Banker sees it. Bluff with it.'
    : 'Keys 1–5 pick · C / T pile · ⏎ play · S stack';
  $('you-pile-cut').classList.toggle('pickable', myTurn && !discardMode && !!state.picked);
  $('you-pile-set').classList.toggle('pickable', myTurn && !discardMode && !!state.picked);
  $('you-pile-cut').classList.toggle('chosen', state.chosenPile === 'cut');
  $('you-pile-set').classList.toggle('chosen', state.chosenPile === 'set');

  const lamp = $('turn-lamp');
  if (state.phase === 'play') {
    $('turn-who').textContent = state.turn === 'you' ? 'YOUR TURN' : 'BANKER THINKS…';
    lamp.classList.toggle('bank', state.turn !== 'you');
  } else if (state.phase === 'matchEnd') {
    $('turn-who').textContent = 'MATCH OVER';
    lamp.classList.remove('bank');
  } else if (state.phase === 'roundEnd') {
    $('turn-who').textContent = 'ROUND OVER';
    lamp.classList.remove('bank');
  } else {
    $('turn-who').textContent = 'ROUND ' + state.round;
    lamp.classList.remove('bank');
  }
  $('dimmer').classList.toggle('hidden', !(state.phase === 'play' && state.turn === 'bank'));
  const terminal = state.phase === 'roundEnd' || state.phase === 'matchEnd';
  const covered = terminal || state.phase === 'title';
  $('message').style.visibility = covered ? 'hidden' : 'visible';
  $('score-panel').style.visibility = covered ? 'hidden' : 'visible';
  if (terminal) { $('you-need-cut').textContent = ''; $('you-need-set').textContent = ''; }
  if (state.message) $('message').innerHTML = state.message;

  $('overlay-title').classList.toggle('hidden', state.phase !== 'title');
  $('overlay-stack').classList.toggle('hidden', state.phase !== 'stack');
  $('overlay-end').classList.toggle('hidden', !(state.phase === 'roundEnd' || state.phase === 'matchEnd'));
  if (state.phase === 'stack') renderStackPair();
  if ((state.phase === 'roundEnd' || state.phase === 'matchEnd') && state.lastResult) renderEnd();
}

function renderStackPair() {
  const pair = $('stack-pair');
  pair.innerHTML = '';
  stackPeek(state.you).forEach((card) => pair.appendChild(cardEl(card, {})));
}

function renderEnd() {
  const r = state.lastResult;
  const stamp = $('end-stamp');
  const youWon = r.winner === 'you';
  const tied = r.youScore === r.bankScore && !r.bigSeven;
  stamp.textContent = r.matchDone
    ? (youWon ? 'MATCH WON' : 'MATCH LOST')
    : (r.bigSeven
      ? (r.bigSevenWho === 'you' ? 'BIG SEVEN' : 'HIS BIG SEVEN')
      : (tied ? 'TIED' : (youWon ? 'ROUND WON' : 'SHORT')));
  stamp.classList.toggle('lose', !youWon);
  $('end-line').textContent = 'YOU ' + r.youScore + ' · BANKER ' + r.bankScore;
  $('end-sub').textContent = r.matchDone
    ? (r.bigSeven
      ? (youWon ? 'A BIG SEVEN — THE MATCH IS YOURS' : 'HIS BIG SEVEN — THE BANKER TAKES THE MATCH')
      : (youWon ? 'THE MATCH IS YOURS' : 'THE BANKER TAKES THE MATCH'))
    : ((youWon ? 'WON' : 'LOST') + ' ROUND ' + r.round +
      (r.bigSeven ? ' — ' + (r.bigSevenWho === 'you' ? 'your' : 'his') + ' Big Seven' : '') +
      (tied ? ' — ties go to ' + (r.round <= 2 ? 'the Banker' : 'you') + ' in round ' + r.round : ''));
  $('end-match').textContent = 'MATCH: YOU ' + state.wins.you + ' — ' + state.wins.bank + ' BANKER';
  $('btn-next').classList.toggle('hidden', r.matchDone);
  $('btn-again').classList.toggle('hidden', !r.matchDone);
  $('btn-again').classList.toggle('danger', !youWon);
  $('btn-lifeline').classList.toggle('hidden', r.matchDone || youWon || !state.lifeline);
}

// --- flow -----------------------------------------------------------------

function say(html) { state.message = html; }

function startMatch(seed) {
  state = newMatch(seed);
  rand = mulberry32(seed ^ 0x9E3779B9);
  startRound(state, seed);
  beginTurn(state, state.turn);
  say(state.turn === 'you'
    ? 'Round 1. Stack your deck, then play toward <b>7</b>.'
    : 'The Banker leads round 1.');
  render();
  if (state.turn === 'bank') setTimeout(bankerStep, 700);
}

function pickCard(cardId) {
  if (state.phase !== 'play' || state.turn !== 'you') return;
  state.picked = state.picked === cardId ? null : cardId;
  render();
}

function choosePile(pile) {
  if (state.phase !== 'play' || state.turn !== 'you' || discardMode) return;
  state.chosenPile = pile;
  render();
}

function doPlay() {
  if (!state.picked || !state.chosenPile) return;
  const card = playCard(state, 'you', state.picked, state.chosenPile);
  state.picked = null;
  const pile = state.chosenPile;
  state.chosenPile = null;
  if (card) {
    const totals = pileTotals(state.you);
    say('You play <b>' + cardLabel(card) + ' ' + card.value + '</b> on ' + pile.toUpperCase() +
      ' — that pile now reads <b>' + totals[pile] + '</b>. Now discard one.');
  }
  discardMode = state.you.hand.length > 0;
  if (!discardMode) endPlayerTurn();
  render();
}

function doDiscard() {
  if (!discardMode || !state.picked) return;
  const card = discardCard(state, 'you', state.picked);
  state.picked = null;
  discardMode = false;
  if (card) say('You show the Banker a <b>' + card.value + '</b>. He is deciding what it means.');
  render();
  endPlayerTurn();
}

function endPlayerTurn() {
  if (roundOver(state)) { finishRound(); return; }
  state.turn = 'bank';
  render();
  setTimeout(bankerStep, 750);
}

function bankerStep() {
  if (state.phase !== 'play') return;
  const note = bankerTurn(state, rand);
  say(note);
  if (roundOver(state)) { finishRound(); return; }
  state.turn = 'you';
  beginTurn(state, 'you');
  say(note + ' Your move — you need <b>' + Math.max(0, TARGET - roundScore(state.you).score) + '</b> more.');
  render();
}

function finishRound() {
  const r = settleRound(state);
  say(r.winner === 'you' ? 'The round is yours.' : 'The Banker takes the round.');
  render();
}

function nextRound() {
  state.round += 1;
  startRound(state, state.seed + state.round * 7919);
  beginTurn(state, state.turn);
  say('Round ' + state.round + '. ' + (state.turn === 'you' ? 'You lead.' : 'The Banker leads.'));
  render();
  if (state.turn === 'bank') setTimeout(bankerStep, 700);
}

function useLifeline() {
  if (!state.lifeline || !state.lastResult) return;
  state.lifeline = false;
  state.wins.bank -= 1; // the lost round is struck from the book
  startRound(state, state.seed + 424243 + state.round * 104729);
  beginTurn(state, state.turn);
  say('Lifeline spent. Round ' + state.round + ' again, fresh hands.');
  render();
  if (state.turn === 'bank') setTimeout(bankerStep, 700);
}

function openStack() {
  if (state.phase !== 'play' || state.turn !== 'you' || state.you.stackUsed) return;
  state.phase = 'stack';
  render();
}

function closeStack(swap) {
  if (state.phase !== 'stack') return;
  const before = state.you.hand.length;
  applyStack(state.you, swap);
  state.phase = 'play';
  $('tray-cards').classList.add('slid');
  say(state.you.hand.length > before
    ? 'Your Steward walks back into your hand. Now play.'
    : (swap ? 'Swapped. The card you wanted comes first now.' : 'Order kept. Play when ready.'));
  render();
}

// --- wiring ---------------------------------------------------------------

$('btn-start').addEventListener('click', () => startMatch(20261218));
$('btn-stack').addEventListener('click', openStack);
$('btn-play').addEventListener('click', doPlay);
$('btn-discard').addEventListener('click', doDiscard);
$('btn-keep').addEventListener('click', () => closeStack(false));
$('btn-swap').addEventListener('click', () => closeStack(true));
$('btn-next').addEventListener('click', nextRound);
$('btn-again').addEventListener('click', () => startMatch(20261218 + Math.floor(Math.random() * 100000)));
$('btn-lifeline').addEventListener('click', useLifeline);
$('you-pile-cut').addEventListener('click', () => choosePile('cut'));
$('you-pile-set').addEventListener('click', () => choosePile('set'));

document.addEventListener('keydown', (ev) => {
  if (state.phase === 'title' && (ev.key === 'Enter' || ev.key === ' ')) { startMatch(20261218); return; }
  if (state.phase === 'stack') {
    if (ev.key === 'Escape') { state.phase = 'play'; render(); }
    if (ev.key === 's' || ev.key === 'S') closeStack(true);
    if (ev.key === 'Enter') closeStack(false);
    return;
  }
  if (state.phase !== 'play' || state.turn !== 'you') return;
  const n = parseInt(ev.key, 10);
  if (n >= 1 && n <= 5 && state.you.hand[n - 1]) pickCard(state.you.hand[n - 1].id);
  else if (ev.key === 'c' || ev.key === 'C') choosePile('cut');
  else if (ev.key === 't' || ev.key === 'T') choosePile('set');
  else if (ev.key === 's' || ev.key === 'S') openStack();
  else if (ev.key === 'Enter') { if (discardMode) doDiscard(); else doPlay(); }
});

render();
