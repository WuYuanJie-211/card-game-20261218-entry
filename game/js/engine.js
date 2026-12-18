// BRINECROWN v2 engine: duel state, rotating lane currents, counter/combo
// power math, lane resolution, the exact kill-chain preview, the exhaustive
// hint search over legal stagings, and the three captain AIs. No DOM here.

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return function nextRandom() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shuffledDeck(cardIds, rng) {
  const deck = cardIds.slice();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = deck[i]; deck[i] = deck[j]; deck[j] = t;
  }
  return deck;
}

function createDuelState(captainId, playerDeckIds, relicIds, seed) {
  const captain = CAPTAINS[captainId];
  const rng = makeSeededRng(seed);
  const state = {
    captainId,
    rng,
    round: 0,
    playerLife: 30 + (relicIds.includes('barnacle-plate') ? 8 : 0),
    playerLifeMax: 30 + (relicIds.includes('barnacle-plate') ? 8 : 0),
    rivalLife: captain.life,
    rivalLifeMax: captain.life,
    relics: relicIds.slice(),
    playerDeck: shuffledDeck(playerDeckIds, rng),
    playerHand: [],
    playerDiscard: [],
    rivalDeck: shuffledDeck(captain.deck, rng),
    rivalHand: [],
    rivalDiscard: [],
    staged: [null, null, null],       // player card ids per lane
    rivalStaged: [[], [], []],        // rival card ids per lane (TWO-FRONT may hold 2)
    tide: 6,
    tideMax: 6,
    phase: 'staging',                 // staging | revealed | won | lost
    lastResolution: null,
    roundsPlayed: 0,
    sweepLastRound: false,
  };
  startRound(state);
  return state;
}

function handSizeFor(state) {
  return state.relics.includes('deep-net') ? 6 : 5;
}

function tidePerRoundFor(state) {
  return 6 + (state.relics.includes('tideglass-lens') ? 1 : 0);
}

// Rotating lane current: one lane, one suit, +1 POWER (+2 with Current Bell).
// Cycles SURFACE/FANG -> REEF/KELP -> TRENCH/LURE -> SURFACE/LURE ... by round.
function laneCurrentForRound(round) {
  const lane = (round - 1) % 3;
  const suit = SUIT_ORDER[(round - 1) % 3];
  return { lane, suit, bonus: 1 };
}

function drawCards(state, who, count) {
  const deckKey = who === 'player' ? 'playerDeck' : 'rivalDeck';
  const handKey = who === 'player' ? 'playerHand' : 'rivalHand';
  const discardKey = who === 'player' ? 'playerDiscard' : 'rivalDiscard';
  for (let n = 0; n < count; n++) {
    if (state[deckKey].length === 0) {
      if (state[discardKey].length === 0) return;
      state[deckKey] = shuffledDeck(state[discardKey], state.rng);
      state[discardKey] = [];
    }
    state[handKey].push(state[deckKey].pop());
  }
}

function startRound(state) {
  state.round += 1;
  state.roundsPlayed = state.round;
  state.staged = [null, null, null];
  state.rivalStaged = [[], [], []];
  state.tideMax = tidePerRoundFor(state);
  state.tide = state.tideMax;
  state.phase = 'staging';
  drawCards(state, 'player', Math.max(0, handSizeFor(state) - state.playerHand.length));
  drawCards(state, 'rival', Math.max(0, 6 - state.rivalHand.length));
  stageRivalCards(state);
}

// ---------- power math: counters, combos, currents, effects, relics ----------
function comboFlagsFor(stagedIds) {
  const suits = stagedIds.filter(Boolean).map((id) => CARD_BY_ID[id].suit);
  const school = new Set(suits).size === 3;
  const pincer = suits.some((s, i) => suits.indexOf(s) !== i);
  return { school, pincer };
}

// beliefRivalPower: when the rival stages face-down, the coach cannot see
// powers, so honest previews estimate each hidden card at this flat power
// (suits are shown on the backs, so counters still read true).
function lanePowerBreakdown(state, laneIndex, stagedOverride, beliefRivalPower) {
  const staged = stagedOverride || state.staged;
  const mine = staged[laneIndex] ? CARD_BY_ID[staged[laneIndex]] : null;
  const theirs = state.rivalStaged[laneIndex].map((id) => CARD_BY_ID[id]);
  const current = laneCurrentForRound(state.round);
  const currentBonus = state.relics.includes('current-bell') ? 2 : 1;
  const myCombos = comboFlagsFor(staged);
  const theirCombos = comboFlagsFor(state.rivalStaged.map((lane) => lane[0] || null));

  function powerOf(card, foeCards, combos, isPlayer) {
    if (!card) return { power: 0, counter: false, parts: [] };
    let power = card.power;
    const parts = [`${card.power}`];
    const counter = foeCards.length > 0 && foeCards.some((foe) => SUITS[card.suit].beats === foe.suit)
      && !foeCards.some((foe) => SUITS[foe.suit].beats === card.suit);
    if (counter) { power += 2; parts.push('+2 counter'); }
    if (counter && card.effect === 'counterPow') { power += card.amount; parts.push(`+${card.amount} counter art`); }
    if (combos.school) { power += 1; parts.push('+1 SCHOOL'); }
    if (combos.pincer) { power += 1; parts.push('+1 PINCER'); }
    if (card.effect === 'pincerPow' && combos.pincer) { power += card.amount; parts.push(`+${card.amount} pincers`); }
    if (current.lane === laneIndex && current.suit === card.suit) { power += currentBonus; parts.push(`+${currentBonus} current`); }
    if (card.effect === 'trenchPow' && laneIndex === 2) { power += card.amount; parts.push(`+${card.amount} trench`); }
    if (foeCards.some((foe) => foe.effect === 'debuff')) { power -= 2; parts.push('−2 ink'); }
    return { power: Math.max(0, power), counter, parts };
  }

  const myPower = powerOf(mine, theirs, myCombos, true);
  let rivalPowerTotal = 0;
  let rivalCounter = false;
  let rivalParts = [];
  if (beliefRivalPower != null) {
    rivalPowerTotal = beliefRivalPower * theirs.length;
  } else {
    for (const foe of theirs) {
      const p = powerOf(foe, mine ? [mine] : [], theirCombos, false);
      rivalPowerTotal += p.power;
      if (p.counter) rivalCounter = true;
      if (rivalParts.length === 0) rivalParts = p.parts;
    }
  }
  return {
    mine, theirs,
    myPower: myPower.power, myCounter: myPower.counter, myParts: myPower.parts,
    rivalPower: rivalPowerTotal, rivalCounter, rivalParts,
    current: current.lane === laneIndex ? current : null,
    school: myCombos.school, pincer: myCombos.pincer,
    rivalSchool: theirCombos.school, rivalPincer: theirCombos.pincer,
  };
}

function laneOutcome(state, laneIndex, stagedOverride, beliefRivalPower) {
  const b = lanePowerBreakdown(state, laneIndex, stagedOverride, beliefRivalPower);
  let winner = 'tie';
  if (b.myPower > b.rivalPower) winner = 'player';
  else if (b.rivalPower > b.myPower) winner = 'rival';
  else if (b.mine && b.mine.effect === 'holdTie' && b.theirs.length > 0) winner = 'player';
  else if (b.theirs.some((c) => c.effect === 'holdTie') && b.mine) winner = 'rival';
  let dmgToRival = 0;
  let dmgToPlayer = 0;
  if (winner === 'player') {
    dmgToRival = b.myPower - b.rivalPower;
    if (b.mine.effect === 'counterDmg' && b.myCounter) dmgToRival += b.mine.amount + (state.relics.includes('sirens-scale') ? 1 : 0);
    if (b.mine.effect === 'winDmg') dmgToRival += b.mine.amount;
  } else if (winner === 'rival') {
    dmgToPlayer = b.rivalPower - b.myPower;
    const lead = b.theirs[0];
    if (lead && lead.effect === 'counterDmg' && b.rivalCounter) dmgToPlayer += lead.amount;
    if (lead && lead.effect === 'winDmg') dmgToPlayer += lead.amount;
    if (b.mine && b.mine.effect === 'loseDmg') dmgToRival += b.mine.amount;
  }
  return { ...b, winner, dmgToRival, dmgToPlayer };
}

// The exact kill-chain: lane-by-lane damage from the current staging.
function computeKillChain(state, stagedOverride, beliefRivalPower) {
  const staged = stagedOverride || state.staged;
  const lanes = [0, 1, 2].map((i) => laneOutcome(state, i, staged, beliefRivalPower));
  const sweep = lanes.every((l) => l.winner === 'player' && l.mine);
  const sweepDmg = sweep ? 4 : 0;
  const totalToRival = lanes.reduce((s, l) => s + l.dmgToRival, 0) + sweepDmg;
  const totalToPlayer = lanes.reduce((s, l) => s + l.dmgToPlayer, 0);
  const luckyDip = lanes.some((l) => l.winner === 'player' && l.mine && l.mine.cost === 1);
  const combos = comboFlagsFor(staged);
  let rivalLeft = state.rivalLife;
  const steps = [];
  lanes.forEach((l, i) => {
    if (l.dmgToRival > 0) { rivalLeft -= l.dmgToRival; steps.push(`−${l.dmgToRival} ${LANES[i]}`); }
  });
  if (sweepDmg > 0) { rivalLeft -= sweepDmg; steps.push(`−${sweepDmg} SWEEP`); }
  const lethal = totalToRival >= state.rivalLife && totalToRival > 0;
  return {
    lanes, sweep, sweepDmg, totalToRival, totalToPlayer, luckyDip,
    school: combos.school, pincer: combos.pincer, lethal,
    rivalLifeAfter: state.rivalLife - totalToRival,
    playerLifeAfter: state.playerLife - totalToPlayer,
    steps,
  };
}

// The hand-checkable breakdown under the Tide Read: every point of lane
// damage is named (margin, counter bonus with its card + relic parts), so a
// reader can verify the chain from the printed card values alone.
function killChainBreakdownText(state, chain) {
  const parts = [];
  let counterNamed = false;
  chain.lanes.forEach((l, i) => {
    if (l.winner !== 'player' || l.dmgToRival <= 0) return;
    const margin = l.myPower - l.rivalPower;
    let text = `${LANES[i]} −${l.dmgToRival} = margin ${margin}`;
    const bonus = l.dmgToRival - margin;
    if (bonus > 0 && l.mine) {
      if (l.mine.effect === 'counterDmg' && l.myCounter) {
        // Name the relic part once in full; later lanes use the short form
        // so the whole breakdown stays on one line.
        const relicPart = state.relics.includes('sirens-scale') ? ` + Scale 1` : '';
        text += counterNamed
          ? ` + counter ${bonus} (${l.mine.amount}${relicPart})`
          : ` + counter ${bonus} (card ${l.mine.amount}${relicPart})`;
        counterNamed = true;
      } else if (l.mine.effect === 'winDmg') {
        text += ` + bite ${bonus}`;
      } else {
        text += ` + bonus ${bonus}`;
      }
    }
    parts.push(text);
  });
  if (chain.sweepDmg > 0) parts.push(`SWEEP −${chain.sweepDmg}`);
  return parts.join('  ·  ');
}

function killChainLineText(state, chain) {
  if (!state.staged.some(Boolean)) return 'Stage cards to read the tide.';
  const parts = [`${state.rivalLife}`];
  let left = state.rivalLife;
  chain.lanes.forEach((l, i) => {
    if (l.dmgToRival > 0) { left -= l.dmgToRival; parts.push(`−${l.dmgToRival} ${LANES[i]} → ${Math.max(0, left)}`); }
  });
  if (chain.sweepDmg > 0) { left -= chain.sweepDmg; parts.push(`−${chain.sweepDmg} SWEEP → ${Math.max(0, left)}`); }
  let line = parts.join('  ');
  if (chain.lethal) line += '  —  LETHAL';
  else if (chain.totalToPlayer > 0) line += `  ·  you take −${chain.totalToPlayer}`;
  return line;
}

// ---------- staging actions ----------
function stagePlayerCard(state, handIndex, laneIndex) {
  if (state.phase !== 'staging') return false;
  if (state.staged[laneIndex]) return false;
  const cardId = state.playerHand[handIndex];
  if (!cardId) return false;
  const card = CARD_BY_ID[cardId];
  if (card.cost > state.tide) return false;
  state.playerHand.splice(handIndex, 1);
  state.staged[laneIndex] = cardId;
  state.tide -= card.cost;
  if (card.effect === 'tidePlayed') state.tide += card.amount;
  if (card.effect === 'drawPlayed') drawCards(state, 'player', card.amount);
  return true;
}

function unstagePlayerCard(state, laneIndex) {
  const cardId = state.staged[laneIndex];
  if (!cardId || state.phase !== 'staging') return false;
  state.staged[laneIndex] = null;
  state.tide += CARD_BY_ID[cardId].cost;
  state.playerHand.push(cardId);
  return true;
}

function undoLastStaging(state, stagingHistory) {
  const last = stagingHistory.pop();
  if (!last) return false;
  return unstagePlayerCard(state, last);
}

// ---------- exhaustive hint search over every legal staging ----------
function findBestStagingByExhaustiveSearch(state) {
  const hand = state.playerHand.slice();
  let best = null;
  const laneChoices = [null, 0, 1, 2];
  // Honest coach: against face-down captains the search estimates hidden
  // powers at 4 instead of peeking at the real cards.
  const belief = CAPTAINS[state.captainId].faceUp ? null : 4;
  function scoreStaging(staged) {
    const chain = computeKillChain(state, staged, belief);
    let score = chain.totalToRival * 10 - chain.totalToPlayer * 12;
    if (chain.lethal) score += 1000;
    if (chain.sweep) score += 40;
    if (chain.luckyDip) score += 6;
    return score;
  }
  function search(cardIndex, staged, tideLeft) {
    if (cardIndex >= hand.length) {
      const score = scoreStaging(staged);
      if (!best || score > best.score) best = { staged: staged.slice(), score };
      return;
    }
    search(cardIndex + 1, staged, tideLeft);
    const card = CARD_BY_ID[hand[cardIndex]];
    if (card.cost > tideLeft) return;
    for (const lane of laneChoices) {
      if (lane === null || staged[lane]) continue;
      staged[lane] = hand[cardIndex];
      search(cardIndex + 1, staged, tideLeft - card.cost);
      staged[lane] = null;
    }
  }
  search(0, [null, null, null], state.tideMax);
  return best;
}

function applyHintStaging(state) {
  const best = findBestStagingByExhaustiveSearch(state);
  if (!best) return null;
  for (let lane = 0; lane < 3; lane++) if (state.staged[lane]) unstagePlayerCard(state, lane);
  const history = [];
  for (let lane = 0; lane < 3; lane++) {
    const cardId = best.staged[lane];
    if (!cardId) continue;
    const handIndex = state.playerHand.indexOf(cardId);
    if (handIndex >= 0 && stagePlayerCard(state, handIndex, lane)) history.push(lane);
  }
  return history;
}

// ---------- captain AI: commits before you stage, never reacts mid-round ----------
function rivalTideForRound(state) {
  let tide = 6;
  if (state.captainId === 'undertow' && state.round % 2 === 0) tide += 1;
  return tide;
}

function stageRivalCards(state) {
  const captain = CAPTAINS[state.captainId];
  let tide = rivalTideForRound(state);
  const hand = state.rivalHand.slice();
  const twoFront = state.captainId === 'grosk' && state.round >= 3;
  // The rival reads you: it prefers the suit that counters what you staged in
  // that lane last round, then raw power. It commits before you stage and
  // never reacts mid-round.
  const readSuits = state.lastPlayerSuits || [null, null, null];
  const lanesOrder = [0, 1, 2].sort(() => state.rng() - 0.5);
  for (const lane of lanesOrder) {
    const affordable = hand.filter((id) => CARD_BY_ID[id].cost <= tide && state.rivalHand.includes(id));
    if (!affordable.length) continue;
    const counterSuit = readSuits[lane]
      ? SUIT_ORDER.find((s) => SUITS[s].beats === readSuits[lane]) : null;
    const pick = affordable.sort((a, b) => {
      const ca = CARD_BY_ID[a]; const cb = CARD_BY_ID[b];
      const scoreA = ca.power + (counterSuit && ca.suit === counterSuit ? 3 : 0);
      const scoreB = cb.power + (counterSuit && cb.suit === counterSuit ? 3 : 0);
      return scoreB - scoreA;
    })[0];
    state.rivalHand.splice(state.rivalHand.indexOf(pick), 1);
    state.rivalStaged[lane].push(pick);
    tide -= CARD_BY_ID[pick].cost;
    if (CARD_BY_ID[pick].effect === 'tidePlayed') tide += CARD_BY_ID[pick].amount;
    if (CARD_BY_ID[pick].effect === 'drawPlayed') drawCards(state, 'rival', CARD_BY_ID[pick].amount);
  }
  if (twoFront) {
    const stackedLane = lanesOrder[0];
    const extra = state.rivalHand.find((id) => CARD_BY_ID[id].cost <= tide);
    if (extra) {
      state.rivalHand.splice(state.rivalHand.indexOf(extra), 1);
      state.rivalStaged[stackedLane].push(extra);
    }
  }
  return captain;
}

// ---------- reveal: resolve lanes left to right, apply damage and effects ----------
function resolveReveal(state) {
  const chain = computeKillChain(state);
  state.rivalLife -= chain.totalToRival;
  state.playerLife -= chain.totalToPlayer;
  state.sweepLastRound = chain.sweep;
  let drewFromLuckyDip = false;
  chain.lanes.forEach((l) => {
    if (l.winner === 'player' && l.mine) {
      if (l.mine.effect === 'healWin') state.playerLife = Math.min(state.playerLifeMax, state.playerLife + l.mine.amount);
      if (l.mine.effect === 'drawWin') drawCards(state, 'player', l.mine.amount);
      if (state.relics.includes('second-wind')) state.playerLife = Math.min(state.playerLifeMax, state.playerLife + 2);
      if (l.mine.cost === 1) drewFromLuckyDip = true;
    }
    if (l.winner === 'rival' && l.mine && l.mine.effect === 'healLose') {
      state.playerLife = Math.min(state.playerLifeMax, state.playerLife + l.mine.amount);
    }
  });
  if (drewFromLuckyDip) drawCards(state, 'player', 1);
  state.lastResolution = chain;
  state.phase = 'revealed';
  if (state.rivalLife <= 0 && state.playerLife > 0) state.phase = 'won';
  else if (state.playerLife <= 0) state.phase = 'lost';
  else if (state.rivalLife <= 0) state.phase = 'won';
  return chain;
}

function finishRoundAndDrawNext(state) {
  // Remember what you showed: the rival's next staging reads these suits.
  state.lastPlayerSuits = state.staged.map((id) => (id ? CARD_BY_ID[id].suit : null));
  for (let lane = 0; lane < 3; lane++) {
    if (state.staged[lane]) state.playerDiscard.push(state.staged[lane]);
    for (const id of state.rivalStaged[lane]) state.rivalDiscard.push(id);
  }
  startRound(state);
}

// AI-vs-AI duel used by the headless termination sim: hint search plays the
// player side, the captain AI plays the rival. Returns rounds played.
function simulateAiVsAiDuel(captainId, seed) {
  const state = createDuelState(captainId, PLAYER_STARTER_DECK, [], seed);
  let guard = 0;
  while (state.phase !== 'won' && state.phase !== 'lost' && guard < 60) {
    guard += 1;
    applyHintStaging(state);
    resolveReveal(state);
    if (state.phase === 'revealed') finishRoundAndDrawNext(state);
  }
  return { phase: state.phase, rounds: state.roundsPlayed, playerLife: state.playerLife, rivalLife: state.rivalLife };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    makeSeededRng, shuffledDeck, createDuelState, laneCurrentForRound, drawCards, startRound,
    comboFlagsFor, lanePowerBreakdown, laneOutcome, computeKillChain, killChainLineText, killChainBreakdownText,
    stagePlayerCard, unstagePlayerCard, undoLastStaging, findBestStagingByExhaustiveSearch,
    applyHintStaging, rivalTideForRound, stageRivalCards, resolveReveal, finishRoundAndDrawNext,
    simulateAiVsAiDuel,
  };
}
