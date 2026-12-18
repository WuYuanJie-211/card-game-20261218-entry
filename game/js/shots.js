// One Beat Ahead — screenshot staging.
//
// ?shot=title|table|win|loss jumps to a seeded state so the four
// screenshots are real renders of this game's own code: the title over a
// set table, a mid-round table where the player reads 5 against the
// Banker's 7, a Big Seven win, and a short loss. With no flag the game
// starts on its title screen as usual.

'use strict';

function shotCard(suit, value, kind) { return makeCard(suit, value, kind || 'plain'); }

function stageTable() {
  state = newMatch(20261218);
  startRound(state, 20261218);
  // Banker: CUT reads 7 (4+3), SET reads 3. Three cards still in hand.
  state.bank.piles.cut = [shotCard('spade', 4), shotCard('diamond', 3)];
  state.bank.piles.set = [shotCard('heart', 3)];
  state.bank.hand = [shotCard('club', 2), shotCard('spade', 5), shotCard('heart', 6)];
  state.bank.discardTop = shotCard('diamond', 5);
  // You: CUT reads 5 (Bolt 2 + spade 2 + the Bolt's +1 token, needs 2),
  // SET reads 4. Bolt in play, stack ready, the spade 2 in hand lands it.
  state.you.piles.cut = [shotCard('diamond', 2, 'bolt'), shotCard('spade', 2)];
  state.you.tokens = { cut: 1, set: 0 };
  state.you.piles.set = [shotCard('heart', 4)];
  state.you.hand = [
    shotCard('diamond', 2, 'bolt'), shotCard('heart', 5), shotCard('club', 6),
    shotCard('diamond', 1, 'steward'), shotCard('spade', 7, 'raw'),
  ];
  state.you.discardTop = shotCard('club', 3);
  state.you.deck = [shotCard('heart', 2), shotCard('spade', 6), shotCard('club', 4),
    shotCard('diamond', 5), shotCard('heart', 1)];
  state.round = 3; // two rounds played, 1-1: this is the third
  state.wins = { you: 1, bank: 1 };
  state.turn = 'you';
  state.phase = 'play';
  state.picked = state.you.hand[0].id;
  state.chosenPile = 'cut';
  say('Your CUT reads <b>5</b> — the Banker sits on <b>7</b>. Play the 2 and land on it.');
}

function stageEnd(won) {
  stageTable();
  // A round ends with both hands empty and four cards played each.
  state.you.hand = [];
  state.bank.hand = [];
  state.picked = null;
  state.chosenPile = null;
  if (won) {
    // CUT: Bolt 2 + spade 3 + spade 1 + the Bolt's +1 token = 7 (Big Seven)
    state.you.piles.cut = [shotCard('diamond', 2, 'bolt'), shotCard('spade', 3), shotCard('spade', 1)];
    state.you.piles.set = [shotCard('heart', 4)];
    state.you.tokens = { cut: 1, set: 0 };
    state.bank.piles.cut = [shotCard('spade', 4), shotCard('diamond', 2)];
    state.bank.piles.set = [shotCard('heart', 3), shotCard('spade', 1)]; // spade on SET counts 0
    state.wins = { you: 3, bank: 1 };
    state.round = 4;
    state.lastResult = {
      winner: 'you', youScore: 7, bankScore: 6,
      youTotals: { cut: 7, set: 4 }, bankTotals: { cut: 6, set: 3 },
      bigSeven: true, bigSevenWho: 'you', matchDone: true, round: 4,
    };
    state.phase = 'matchEnd';
  } else {
    // CUT: Bolt 2 + spade 1 + the Bolt's +1 token = 4
    state.you.piles.cut = [shotCard('diamond', 2, 'bolt'), shotCard('spade', 1)];
    state.you.piles.set = [shotCard('heart', 3), shotCard('spade', 1)]; // spade on SET counts 0
    state.you.tokens = { cut: 1, set: 0 };
    state.bank.piles.cut = [shotCard('spade', 4), shotCard('diamond', 3)];
    state.bank.piles.set = [shotCard('heart', 3), shotCard('spade', 1)];
    state.you.stackUsed = true;
    state.wins = { you: 1, bank: 3 };
    state.round = 4;
    state.lastResult = {
      winner: 'bank', youScore: 4, bankScore: 7,
      youTotals: { cut: 4, set: 3 }, bankTotals: { cut: 7, set: 3 },
      bigSeven: false, bigSevenWho: null, matchDone: true, round: 4,
    };
    state.phase = 'matchEnd';
  }
  say(won ? 'A Big Seven. The match is yours.' : 'Short. The Banker takes the match.');
}

(function boot() {
  const flag = new URLSearchParams(location.search).get('shot');
  if (flag === 'table') { stageTable(); render(); return; }
  if (flag === 'win') { stageEnd(true); render(); return; }
  if (flag === 'loss') { stageEnd(false); render(); return; }
  if (flag === 'title') {
    stageTable();
    state.phase = 'title';
    state.round = 1;
    state.wins = { you: 0, bank: 0 };
    state.picked = null;
    state.chosenPile = null;
    say('Round 1. Stack your deck, then play toward <b>7</b>.');
    render();
    return;
  }
  render();
})();
