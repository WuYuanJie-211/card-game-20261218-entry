// One Beat Ahead — the Banker, an honest three-value opponent.
//
// He never sees your hand and never looks past the top two cards of his
// own deck. Each turn he:
//   1. STACKS once a round, only when one of his piles sits 1-2 short of
//      7: he buries his worst card behind his best. In rounds 3+ he also
//      stacks for a Big Seven when one card could complete it.
//   2. PLAYS the card-and-pile pair that leaves his better pile closest
//      to 7 without overshooting, preferring on-suit plays. He holds a
//      Bolt back until a pile sits at 5 or 6, so the +1 token lands
//      where it can finish the job. Your face-up discard is information:
//      if it shows a card he needed, he assumes your hidden hand runs
//      strong and favours the safer pile — the bluff tax.
//   3. DISCARDS his least useful card, but one time in five he discards
//      a high card face-up as a lie, hoping you play around a threat
//      that is already gone.
//
// Difficulty is one number, Bluff Accuracy: how often he correctly reads
// a lying discard. 45% is the shipped setting.

'use strict';

const BLUFF_ACCURACY = 0.45;

function bankerStackChoice(state, rand) {
  const p = state.bank;
  if (p.stackUsed || p.deck.length < 2) return null;
  const totals = pileTotals(p);
  const near = Math.abs(TARGET - totals.cut) <= 2 || Math.abs(TARGET - totals.set) <= 2;
  const bigSevenHunt = state.round >= 3 && hasBoltInPlay(p) &&
    (totals.cut >= 5 || totals.set >= 5);
  if (!near && !bigSevenHunt) return null;
  const top = stackPeek(p);
  // Bury the worse card: the better card should be drawn first.
  const worth = (c) => Math.max(
    effectiveValue(c, 'cut', hasBoltInPlay(p)),
    effectiveValue(c, 'set', hasBoltInPlay(p)),
  );
  return worth(top[1]) > worth(top[0]);
}

function bankerPlayChoice(state, rand) {
  const p = state.bank;
  const totalsNow = pileTotals(p);
  const yourDiscard = state.you.discardTop;
  const readsBluff = yourDiscard && yourDiscard.value >= 5 && rand() < BLUFF_ACCURACY;
  let best = null;
  for (const card of p.hand) {
    for (const pile of ['cut', 'set']) {
      const boltAfter = hasBoltInPlay(p) || card.kind === 'bolt';
      const gained = effectiveValue(card, pile, boltAfter);
      const newTotal = totalsNow[pile] + gained + (card.kind === 'bolt' ? 1 : 0);
      const otherTotal = totalsNow[pile === 'cut' ? 'set' : 'cut'];
      const bestScore = Math.max(pileScore(newTotal), pileScore(otherTotal));
      let merit = bestScore * 10 - Math.abs(TARGET - newTotal);
      if (isOnSuit(card, pile)) merit += 2;
      if (newTotal === TARGET && boltAfter) merit += 40; // Big Seven
      if (newTotal > TARGET) merit -= (newTotal - TARGET) * 6;
      // Hold the Bolt until a pile is close enough for the token to matter.
      if (card.kind === 'bolt' && totalsNow.cut < 5 && totalsNow.set < 5) merit -= 8;
      // A Raw with no Bolt in play is a dead card; park it off-suit cheaply.
      if (card.kind === 'raw' && !boltAfter) merit -= 5;
      // If he reads your discard as a bluff, he protects his better pile.
      if (readsBluff && newTotal > TARGET) merit -= 4;
      if (!best || merit > best.merit) best = { cardId: card.id, pile: pile, merit: merit };
    }
  }
  return best;
}

function bankerDiscardChoice(state, rand) {
  const p = state.bank;
  if (p.hand.length === 0) return null;
  const worth = (c) => Math.max(
    effectiveValue(c, 'cut', hasBoltInPlay(p)),
    effectiveValue(c, 'set', hasBoltInPlay(p)),
  );
  const sorted = p.hand.slice().sort((a, b) => worth(a) - worth(b));
  // One time in five, lie: show a high card he no longer holds.
  if (rand() < 0.2 && sorted.length > 1) return sorted[sorted.length - 1].id;
  return sorted[0].id;
}

// Runs one full Banker turn. Returns a short narration for the table.
function bankerTurn(state, rand) {
  const notes = [];
  beginTurn(state, 'bank');
  const swap = bankerStackChoice(state, rand);
  if (swap !== null) {
    applyStack(state.bank, swap);
    notes.push('The Banker stacks his deck.');
  }
  const play = bankerPlayChoice(state, rand);
  if (play) {
    const card = playCard(state, 'bank', play.cardId, play.pile);
    if (card) {
      notes.push('The Banker plays ' + cardLabel(card) + ' ' + card.value +
        ' on ' + play.pile.toUpperCase() + '.');
    }
  }
  const drop = bankerDiscardChoice(state, rand);
  if (drop) discardCard(state, 'bank', drop);
  return notes.join(' ');
}
