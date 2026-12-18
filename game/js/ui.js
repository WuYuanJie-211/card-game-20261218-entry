// BRINECROWN v2 UI: campaign flow (title -> 8-duel Descent -> relic draft ->
// crown), clash rendering with the big rival portrait, slim wheel-and-REVEAL
// rail and combo glow tags on the lanes, mouse + keyboard staging, the
// kill-chain damage arrow, coach lines, and WebAudio blips behind the toggle.

const G = {
  screen: 'title',
  campaign: null,
  duel: null,
  selectedHandIndex: -1,
  focusLane: 1,
  stagingHistory: [],
  soundOn: false,
  audioCtx: null,
  draft: null,
  seedCounter: 20261218,
};

function el(id) { return document.getElementById(id); }
function setStatus(text) { el('status-line').textContent = text; }

// ---------- sound: tiny WebAudio blips, created on first user gesture ----------
function ensureAudioContext() {
  if (!G.audioCtx && typeof window !== 'undefined' && window.AudioContext) {
    G.audioCtx = new window.AudioContext();
  }
  return G.audioCtx;
}
function playBlip(freq, dur, type) {
  if (!G.soundOn) return;
  const ctx = ensureAudioContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.12, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.connect(gain); gain.connect(ctx.destination);
  osc.start(); osc.stop(ctx.currentTime + dur);
}
function playStageSound() { playBlip(660, 0.09, 'triangle'); }
function playRevealSound() { playBlip(196, 0.22, 'sawtooth'); setTimeout(() => playBlip(392, 0.16, 'triangle'), 90); }
function playWinSound() { [523, 659, 784].forEach((f, i) => setTimeout(() => playBlip(f, 0.18, 'triangle'), i * 110)); }
function playLoseSound() { [330, 262, 196].forEach((f, i) => setTimeout(() => playBlip(f, 0.22, 'sine'), i * 130)); }

// ---------- campaign flow ----------
function startCampaign() {
  G.campaign = {
    duelIndex: 0,
    relics: [],
    deck: PLAYER_STARTER_DECK.slice(),
    totalRounds: 0,
    duelsWon: 0,
  };
  startNextDuel();
}

function startNextDuel() {
  const captainId = CAMPAIGN_ORDER[G.campaign.duelIndex];
  G.seedCounter += 977;
  G.duel = createDuelState(captainId, G.campaign.deck, G.campaign.relics, G.seedCounter);
  G.selectedHandIndex = -1;
  G.stagingHistory = [];
  G.draft = null;
  G.screen = 'clash';
  renderAll();
  setStatus(`Duel ${G.campaign.duelIndex + 1} of 8 against ${CAPTAINS[captainId].name}.`);
}

function onDuelWon() {
  G.campaign.duelsWon += 1;
  G.campaign.totalRounds += G.duel.roundsPlayed;
  playWinSound();
  if (G.campaign.duelIndex >= 7) {
    G.screen = 'crown';
    el('crown-art').innerHTML = crownLureArtSvg();
    el('crown-stats-line').textContent =
      `8 duels won · ${G.campaign.totalRounds} rounds · ${G.campaign.relics.length} relics · deck of ${G.campaign.deck.length}`;
    renderAll();
    return;
  }
  const rng = makeSeededRng(G.seedCounter + 31);
  const unowned = RELICS.filter((r) => !G.campaign.relics.includes(r.id));
  const relicChoices = shuffledDeck(unowned.map((r) => r.id), rng).slice(0, 3);
  G.draft = { step: 'relic', relicChoices, pickedRelic: null };
  G.screen = 'win';
  renderAll();
}

function onDuelLost() {
  G.campaign.totalRounds += G.duel.roundsPlayed;
  playLoseSound();
  G.screen = 'loss';
  renderAll();
}

function pickRelicFromDraft(relicId) {
  if (!G.draft || G.draft.step !== 'relic') return;
  G.draft.pickedRelic = relicId;
  if (relicId) G.campaign.relics.push(relicId);
  G.draft.step = 'done';
  playStageSound();
  renderAll();
}

function advanceToNextDuel() {
  G.campaign.duelIndex += 1;
  startNextDuel();
}

// ---------- clash actions ----------
function onHandCardClicked(handIndex) {
  if (!G.duel || G.duel.phase !== 'staging') return;
  G.selectedHandIndex = handIndex;
  playBlip(520, 0.05, 'triangle');
  renderAll();
}

function onLaneClicked(laneIndex) {
  if (!G.duel) return;
  if (G.duel.phase !== 'staging') return;
  if (G.duel.staged[laneIndex]) {
    unstagePlayerCard(G.duel, laneIndex);
    G.stagingHistory = G.stagingHistory.filter((l) => l !== laneIndex);
    renderAll();
    return;
  }
  if (G.selectedHandIndex < 0) { G.focusLane = laneIndex; renderAll(); return; }
  if (stagePlayerCard(G.duel, G.selectedHandIndex, laneIndex)) {
    G.stagingHistory.push(laneIndex);
    G.selectedHandIndex = -1;
    G.focusLane = laneIndex;
    playStageSound();
  } else {
    playBlip(180, 0.08, 'square');
  }
  renderAll();
}

function onRevealClicked() {
  if (!G.duel) return;
  if (G.duel.phase === 'staging') {
    resolveReveal(G.duel);
    playRevealSound();
    renderAll();
    if (G.duel.phase === 'won') setTimeout(onDuelWon, 650);
    else if (G.duel.phase === 'lost') setTimeout(onDuelLost, 650);
  } else if (G.duel.phase === 'revealed') {
    finishRoundAndDrawNext(G.duel);
    G.stagingHistory = [];
    G.selectedHandIndex = -1;
    renderAll();
  }
}

function onHintClicked() {
  if (!G.duel || G.duel.phase !== 'staging') return;
  const history = applyHintStaging(G.duel);
  if (history) G.stagingHistory = history;
  G.selectedHandIndex = -1;
  playBlip(784, 0.09, 'triangle');
  renderAll();
}

function onUndoClicked() {
  if (!G.duel || G.duel.phase !== 'staging') return;
  undoLastStaging(G.duel, G.stagingHistory);
  renderAll();
}

// ---------- coach line: one short tutorial sentence per state ----------
function coachLineForState(state, chain) {
  if (!state) return '';
  if (state.phase === 'won') return 'The duel is yours. Draft your reward.';
  if (state.phase === 'lost') return 'The tide closes over the court.';
  if (state.phase === 'revealed') {
    if (chain.sweep) return 'Tide Sweep! Every lane held.';
    if (chain.totalToRival > chain.totalToPlayer) return 'A winning round. Press the advantage.';
    if (chain.totalToPlayer > 0) return 'That round cost you. Counter their suit next.';
    return 'A drawn round. Re-stage and strike.';
  }
  const stagedCount = state.staged.filter(Boolean).length;
  if (chain.lethal) return 'Lethal on the table — reveal and take the duel.';
  if (stagedCount === 0) {
    const captain = CAPTAINS[state.captainId];
    return captain.faceUp
      ? 'Her cards are face-up: stage the suit that counters each lane.'
      : 'Stage a card in each lane; the current chip boosts one suit.';
  }
  if (stagedCount < 3) return 'Fill the empty lane — an open lane takes full damage.';
  if (chain.sweep) return 'Sweep it: hold every lane and the bonus lands.';
  return 'Read the Tide Read, then reveal when it favours you.';
}

// ---------- card rendering ----------
function cardFaceHtml(card, opts) {
  const suit = SUITS[card.suit];
  const classes = ['card-face'];
  if (opts && opts.staged) classes.push('staged-glow');
  if (opts && opts.selected) classes.push('selected-card');
  if (opts && opts.unaffordable) classes.push('unaffordable-card');
  if (opts && opts.laneCard) classes.push('lane-card');
  return `<div class="${classes.join(' ')}" style="--suit:${suit.colour};--suit-dark:${suit.dark}" data-card-id="${card.id}">
    <div class="card-cost-pip">${card.cost}</div>
    <div class="card-power-numeral">${card.power}</div>
    <div class="card-suit-shape">${suit.shape}</div>
    <div class="card-art-window">${creatureArtSvg(card.art, suit.colour)}</div>
    <div class="card-name">${card.name}</div>
    <div class="card-effect-line">${card.text}</div>
    <div class="card-owner-tag">${opts && opts.rival ? 'RIVAL' : 'YOU'}</div>
  </div>`;
}

function cardBackHtml(card) {
  const suit = SUITS[card.suit];
  return `<div class="card-face lane-card card-back" style="--suit:${suit.colour};--suit-dark:${suit.dark}">
    <div class="card-suit-shape">${suit.shape}</div>
    <div class="card-art-window">${cardBackSvg()}</div>
    <div class="card-name">Face down</div>
    <div class="card-effect-line">${card.suit} · power hidden</div>
    <div class="card-owner-tag">RIVAL</div>
  </div>`;
}

// The lane the damage arrow flies from: most damage, ties broken toward
// the leftmost lane so the arc to the rival LIFE stays short and clean.
function pickDamageArrowLane(chain) {
  let best = 0;
  chain.lanes.forEach((l, i) => {
    if (l.dmgToRival > chain.lanes[best].dmgToRival) best = i;
  });
  return best;
}

// Active combos ride on the lanes as tiny glow tags, not in a rail list.
// Rival combo bonuses get their own tags too: every +1 in a lane total must
// be visible on the frame, whichever side earned it.
function laneComboTagsHtml(state, laneIndex, chain) {
  const outcome = chain.lanes[laneIndex];
  const tags = [];
  if (chain.school && outcome.mine) tags.push('<span class="lane-combo-tag">SCHOOL+1</span>');
  if (chain.pincer && outcome.mine) tags.push('<span class="lane-combo-tag">PINCER+1</span>');
  if (outcome.rivalSchool && outcome.theirs.length) tags.push('<span class="lane-combo-tag rival-tag">RIVAL SCHOOL+1</span>');
  if (outcome.rivalPincer && outcome.theirs.length) tags.push('<span class="lane-combo-tag rival-tag">RIVAL PINCER+1</span>');
  if (outcome.winner === 'player' && outcome.mine && outcome.mine.cost === 1) {
    tags.push('<span class="lane-combo-tag dip-tag">DIP·DRAW</span>');
  }
  return tags.join('');
}

function laneHtml(state, laneIndex, chain) {
  const outcome = chain.lanes[laneIndex];
  const captain = CAPTAINS[state.captainId];
  const current = laneCurrentForRound(state.round);
  const currentBonus = state.relics.includes('current-bell') ? 2 : 1;
  const showRival = captain.faceUp || state.phase !== 'staging';
  const maxDmgLane = pickDamageArrowLane(chain);
  const showDmgBadge = laneIndex === maxDmgLane && outcome.dmgToRival > 0 && state.phase === 'staging';
  // One sign convention everywhere: damage reads as a negative number on
  // the life it removes (rival damage teal, your damage pink).
  let resultChip = '';
  if (state.phase === 'staging') {
    if (outcome.myCounter && outcome.mine) resultChip = `<div class="lane-result-chip counter-chip">COUNTER +2</div>`;
    else if (outcome.winner === 'player' && outcome.mine) resultChip = `<div class="lane-result-chip won-chip">−${outcome.dmgToRival} DMG</div>`;
    else if (outcome.winner === 'rival' && outcome.theirs.length) resultChip = `<div class="lane-result-chip lost-chip">−${outcome.dmgToPlayer} LIFE</div>`;
    else if (outcome.mine && outcome.theirs.length) resultChip = `<div class="lane-result-chip tie-chip">TIED</div>`;
  } else {
    if (outcome.winner === 'player') resultChip = `<div class="lane-result-chip won-chip">−${outcome.dmgToRival} DMG</div>`;
    else if (outcome.winner === 'rival') resultChip = `<div class="lane-result-chip lost-chip">−${outcome.dmgToPlayer} LIFE</div>`;
    else resultChip = `<div class="lane-result-chip tie-chip">TIED</div>`;
  }
  if (laneIndex === 2 && chain.sweep) resultChip += `<div class="lane-result-chip sweep-chip">SWEEP −4</div>`;
  resultChip += laneComboTagsHtml(state, laneIndex, chain);
  const myCard = outcome.mine
    ? cardFaceHtml(outcome.mine, { staged: true, laneCard: true })
    : `<div class="lane-empty-slot">stage here</div>`;
  let rivalCard = `<div class="lane-empty-slot rival-slot">open water</div>`;
  if (outcome.theirs.length) {
    rivalCard = outcome.theirs.map((c) => (showRival ? cardFaceHtml(c, { laneCard: true, rival: true }) : cardBackHtml(c))).join('');
  }
  const rivalScore = showRival || state.phase !== 'staging' ? outcome.rivalPower : '?';
  const currentChip = current.lane === laneIndex
    ? `<span class="lane-current-chip" style="--suit:${SUITS[current.suit].colour}">CURRENT +${currentBonus} ${current.suit} ${SUITS[current.suit].shape}</span>` : '';
  return `<div class="lane-column ${G.focusLane === laneIndex && state.phase === 'staging' ? 'lane-focused' : ''}" data-lane="${laneIndex}">
    <div class="lane-header"><span class="lane-name">${LANES[laneIndex]}</span>${currentChip}</div>
    <div class="lane-score-row"><span class="lane-score you-score">${outcome.myPower}</span><span class="lane-score-x">×</span><span class="lane-score rival-score">${rivalScore}</span></div>
    <div class="lane-cards-row">${myCard}<div class="lane-vs-divider">VS${showDmgBadge ? `<span class="lane-dmg-badge">−${outcome.dmgToRival} DMG</span>` : ''}</div>${rivalCard}</div>
    <div class="lane-chip-row">${resultChip}</div>
  </div>`;
}

function counterWheelHtml(chain) {
  const livePairs = [];
  chain.lanes.forEach((l) => {
    if (l.myCounter && l.mine && l.theirs.length) livePairs.push(`${l.mine.suit} ▸ ${l.theirs[0].suit}`);
  });
  const node = (suit, x, y) => `<g><circle cx="${x}" cy="${y}" r="17" fill="${SUITS[suit].dark}" stroke="${SUITS[suit].colour}" stroke-width="3"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-size="16" fill="${SUITS[suit].colour}">${SUITS[suit].shape}</text><text x="${x}" y="${y + 30}" text-anchor="middle" font-size="9" fill="#cfe8ff">${suit}</text></g>`;
  const edge = (x1, y1, x2, y2, pair) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${livePairs.includes(pair) ? '#f5b93f' : '#3a5a80'}" stroke-width="${livePairs.includes(pair) ? 4 : 2}"/>`;
  el('counter-live-line').textContent = livePairs.length ? livePairs.join(' · ') : 'COUNTER LIVE: —';
  return `<svg viewBox="0 0 150 108" class="wheel-svg">
    ${edge(75, 26, 34, 74, 'FANG ▸ KELP')}${edge(34, 74, 116, 74, 'KELP ▸ LURE')}${edge(116, 74, 75, 26, 'LURE ▸ FANG')}
    ${node('FANG', 75, 24)}${node('KELP', 32, 76)}${node('LURE', 118, 76)}
  </svg>`;
}

function campaignDotsHtml() {
  if (!G.campaign) return '';
  return CAMPAIGN_ORDER.map((captainId, i) => {
    const cls = i < G.campaign.duelIndex ? 'dot-done' : i === G.campaign.duelIndex ? 'dot-current' : 'dot-locked';
    return `<span class="campaign-dot ${cls}" title="Duel ${i + 1}: ${CAPTAINS[captainId].name}">${i + 1}</span>`;
  }).join('');
}

function campaignMapStripHtml() {
  if (!G.campaign) return '';
  return CAMPAIGN_ORDER.map((captainId, i) => {
    const captain = CAPTAINS[captainId];
    const cls = i < G.campaign.duelIndex ? 'map-done' : i === G.campaign.duelIndex ? 'map-current' : 'map-locked';
    const stateText = i < G.campaign.duelIndex ? 'WON' : i === G.campaign.duelIndex ? 'JUST WON' : `${captain.life} LIFE`;
    return `<div class="map-node ${cls}"><div class="map-node-portrait">${captainPortraitSvg(captain.portrait)}</div><div class="map-node-name">${captain.name.replace('Captain ', '').replace('Bailiff ', '').replace('The ', '')}</div><div class="map-node-state">${stateText}</div></div>`;
  }).join('<div class="map-link"></div>');
}

// ---------- the damage arrow from the winning lane to the rival LIFE ----------
function drawDamageArrow(chain) {
  const svg = el('damage-arrow-layer');
  const state = G.duel;
  if (!state || state.phase !== 'staging' || chain.totalToRival <= 0) { svg.innerHTML = ''; return; }
  const stageRect = el('stage').getBoundingClientRect();
  const scale = stageRect.width / 1280;
  const maxDmgLane = pickDamageArrowLane(chain);
  const laneEl = document.querySelector(`.lane-column[data-lane="${maxDmgLane}"] .lane-vs-divider`);
  const lifeEl = el('rival-life-block');
  if (!laneEl || !lifeEl) { svg.innerHTML = ''; return; }
  const a = laneEl.getBoundingClientRect();
  const b = lifeEl.getBoundingClientRect();
  const x1 = (a.left + a.width / 2 - stageRect.left) / scale;
  const y1 = (a.top + a.height / 2 - stageRect.top) / scale;
  const x2 = (b.right - stageRect.left) / scale;
  const y2 = (b.top + 34 - stageRect.top) / scale;
  // Corridor route: rise just under the score row, run left above the card
  // tops, then dive down the column gap into the rival LIFE block. The path
  // stays clear of score numerals, cost pips, card art, and text lines.
  const corridorY = (a.top - stageRect.top) / scale - 34;
  const diveX = x2 + 12;
  svg.setAttribute('viewBox', '0 0 1280 480');
  svg.innerHTML = `<defs><marker id="arrow-head" markerWidth="10" markerHeight="10" refX="7" refY="3" orient="auto"><path d="M0 0 L8 3 L0 6Z" fill="#ff5a7a"/></marker></defs>
    <path d="M ${x1} ${y1} C ${x1} ${corridorY + 6}, ${x1 - 34} ${corridorY}, ${diveX + 26} ${corridorY} C ${diveX} ${corridorY}, ${diveX - 2} ${y2 - 70}, ${x2 - 38} ${y2}" fill="none" stroke="#ff5a7a" stroke-width="4" stroke-dasharray="9 6" marker-end="url(#arrow-head)"/>`;
}

// ---------- main render ----------
function renderClash() {
  const state = G.duel;
  if (!state) return;
  const captain = CAPTAINS[state.captainId];
  const chain = computeKillChain(state);
  el('duel-index').textContent = `${G.campaign.duelIndex + 1}/8`;
  el('round-index').textContent = `${state.round}`;
  el('rival-portrait-frame').innerHTML = captainPortraitSvg(captain.portrait);
  el('rival-name').textContent = captain.name;
  el('rival-title').textContent = captain.title;
  el('rival-signature-chip').textContent = captain.signature;
  el('rival-intent-bubble').textContent = captain.intent;
  el('rival-life-numeral').textContent = `${Math.max(0, state.rivalLife)}`;
  el('rival-life-max').textContent = `/ ${state.rivalLifeMax}`;
  el('your-life-numeral').textContent = `${Math.max(0, state.playerLife)}`;
  el('your-life-max').textContent = `/ ${state.playerLifeMax}`;
  el('rival-deck-count').textContent = `${state.rivalDeck.length}`;
  el('rival-discard-count').textContent = `${state.rivalDiscard.length}`;
  el('your-deck-count').textContent = `${state.playerDeck.length}`;
  el('your-discard-count').textContent = `${state.playerDiscard.length}`;
  el('tide-numeral').textContent = `${state.tide}/${state.tideMax}`;
  el('tide-pips').innerHTML = Array.from({ length: state.tideMax }, (_, i) =>
    `<span class="tide-pip ${i < state.tide ? 'pip-full' : 'pip-empty'}"></span>`).join('');
  el('lanes-row').innerHTML = [0, 1, 2].map((i) => laneHtml(state, i, chain)).join('');
  document.querySelectorAll('.lane-column').forEach((node) => {
    node.addEventListener('click', () => onLaneClicked(Number(node.dataset.lane)));
  });
  el('coach-line').textContent = coachLineForState(state, chain);
  const chainText = el('kill-chain-text');
  if (!captain.faceUp && state.phase === 'staging' && state.staged.some(Boolean)) {
    const powers = chain.lanes.map((l, i) => `${LANES[i]} ${l.myPower}`).join(' · ');
    chainText.textContent = `${powers} — rival face-down, reveal to read the rest`;
    el('kill-chain-breakdown').textContent = '';
    el('kill-chain-line').classList.remove('lethal-flash');
  } else {
    chainText.textContent = killChainLineText(state, chain);
    el('kill-chain-breakdown').textContent = killChainBreakdownText(state, chain);
    el('kill-chain-line').classList.toggle('lethal-flash', chain.lethal && state.phase === 'staging');
  }
  el('counter-wheel-diagram').innerHTML = counterWheelHtml(chain);
  el('top-relic-icons').innerHTML = G.campaign.relics
    .map((id) => `<span class="relic-chip" title="${RELIC_BY_ID[id].name}: ${RELIC_BY_ID[id].text}"><span class="relic-icon">${RELIC_BY_ID[id].icon}</span><span class="relic-chip-name">${RELIC_BY_ID[id].name.split(' ').pop()}</span></span>`).join('');
  el('top-campaign-dots').innerHTML = campaignDotsHtml();
  const revealBtn = el('reveal-button');
  if (state.phase === 'staging') revealBtn.innerHTML = 'REVEAL<span>SPACE · resolve round</span>';
  else if (state.phase === 'revealed') revealBtn.innerHTML = 'NEXT ROUND<span>SPACE · draw and stage</span>';
  else revealBtn.innerHTML = state.phase === 'won' ? 'DUEL WON<span>draft your reward</span>' : 'DUEL LOST<span>the tide takes you</span>';
  el('hand-row').classList.toggle('hand-six', state.playerHand.length >= 6);
  el('hand-row').innerHTML = state.playerHand.map((cardId, i) => {
    const card = CARD_BY_ID[cardId];
    return `<div class="hand-card-slot" data-hand="${i}">${cardFaceHtml(card, {
      selected: G.selectedHandIndex === i,
      unaffordable: card.cost > state.tide && state.phase === 'staging',
    })}<div class="hand-key-hint">${i + 1}</div></div>`;
  }).join('');
  document.querySelectorAll('.hand-card-slot').forEach((node) => {
    node.addEventListener('click', () => onHandCardClicked(Number(node.dataset.hand)));
  });
  el('sound-toggle').textContent = G.soundOn ? 'SOUND ON' : 'SOUND OFF';
  requestAnimationFrame(() => drawDamageArrow(chain));
}

function renderTitle() {
  el('title-crown-art').innerHTML = crownLureArtSvg();
  el('title-captain-cards').innerHTML = ['morrow', 'grosk', 'undertow'].map((id) => {
    const c = CAPTAINS[id];
    return `<div class="title-captain-card"><div class="title-captain-portrait">${captainPortraitSvg(c.portrait)}</div>
      <div class="title-captain-name">${c.name}</div><div class="title-captain-rule">${c.signature} · ${c.life} LIFE</div>
      <div class="title-captain-text">${c.signatureText}</div></div>`;
  }).join('');
}

function renderWin() {
  const state = G.duel;
  el('win-banner').textContent = state.sweepLastRound ? 'TIDE SWEEP — DUEL WON' : 'DUEL WON';
  el('win-stats-line').textContent =
    `Duel ${G.campaign.duelIndex + 1}/8 · ${state.roundsPlayed} rounds · your LIFE ${Math.max(0, state.playerLife)}/${state.playerLifeMax} · deck ${G.campaign.deck.length} cards`;
  const draft = G.draft;
  el('relic-draft-row').innerHTML = '';
  if (draft && draft.step === 'relic') {
    el('draft-heading').textContent = 'CHOOSE A RELIC — 1 OF 3';
    el('relic-draft-row').innerHTML = draft.relicChoices.map((id) => {
      const r = RELIC_BY_ID[id];
      const picked = draft.pickedRelic === id;
      return `<button class="relic-draft-card ${picked ? 'relic-picked' : ''}" data-relic="${id}" type="button"><span class="relic-draft-icon">${r.icon}</span><span class="relic-draft-name">${r.name}</span><span class="relic-draft-text">${r.text}</span>${picked ? '<span class="relic-kept-tag">KEPT</span>' : ''}</button>`;
    }).join('');
    document.querySelectorAll('.relic-draft-card').forEach((node) => {
      node.addEventListener('click', () => pickRelicFromDraft(node.dataset.relic));
    });
  } else if (draft) {
    el('draft-heading').textContent = `KEPT: ${RELIC_BY_ID[draft.pickedRelic].name} — ${RELIC_BY_ID[draft.pickedRelic].text}`;
  }
  el('campaign-map-strip').innerHTML = campaignMapStripHtml();
  el('next-duel-button').disabled = !(draft && (draft.step === 'done' || draft.pickedRelic));
}

function renderLoss() {
  const state = G.duel;
  const captain = CAPTAINS[state.captainId];
  el('loss-portrait-frame').innerHTML = captainPortraitSvg(captain.portrait);
  el('loss-stats-line').textContent =
    `${captain.name} keeps ${Math.max(0, state.rivalLife)} of ${state.rivalLifeMax} LIFE · your LIFE 0/${state.playerLifeMax} · duel ${G.campaign.duelIndex + 1}/8 after ${state.roundsPlayed} rounds`;
}

function renderAll() {
  el('screen-title').style.display = G.screen === 'title' ? 'flex' : 'none';
  el('screen-win').style.display = G.screen === 'win' ? 'flex' : 'none';
  el('screen-loss').style.display = G.screen === 'loss' ? 'flex' : 'none';
  el('screen-crown').style.display = G.screen === 'crown' ? 'flex' : 'none';
  el('screen-clash').style.visibility = G.screen === 'clash' ? 'visible' : 'hidden';
  if (G.screen === 'title') renderTitle();
  if (G.duel) renderClash();
  if (G.screen === 'win') renderWin();
  if (G.screen === 'loss') renderLoss();
}

// ---------- input: keyboard staging ----------
function onKeyDown(event) {
  if (G.screen !== 'clash' || !G.duel) return;
  const key = event.key;
  if (key >= '1' && key <= '6') {
    const idx = Number(key) - 1;
    if (idx < G.duel.playerHand.length) onHandCardClicked(idx);
  } else if (key === 'ArrowLeft') { G.focusLane = Math.max(0, G.focusLane - 1); renderAll(); }
  else if (key === 'ArrowRight') { G.focusLane = Math.min(2, G.focusLane + 1); renderAll(); }
  else if (key === 'ArrowUp' || key === 'ArrowDown') {
    G.focusLane = (G.focusLane + (key === 'ArrowDown' ? 1 : 2)) % 3; renderAll();
  } else if (key === 'Enter') { event.preventDefault(); onLaneClicked(G.focusLane); }
  else if (key === ' ' || key === 'Spacebar') { event.preventDefault(); onRevealClicked(); }
  else if (key === 'u' || key === 'U') onUndoClicked();
  else if (key === 'h' || key === 'H') onHintClicked();
  else if (key === 'q' || key === 'Q') onLaneClicked(0);
  else if (key === 'w' || key === 'W') onLaneClicked(1);
  else if (key === 'e' || key === 'E') onLaneClicked(2);
  else if (key === 'm' || key === 'M') toggleSound();
}

function toggleSound() {
  G.soundOn = !G.soundOn;
  if (G.soundOn) { ensureAudioContext(); playBlip(660, 0.08, 'triangle'); }
  renderAll();
}

// ---------- stage scaling + ocean dressing ----------
function fitStageToWindow() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 480);
  el('stage').style.transform = `translate(-50%, -50%) scale(${scale})`;
}

function buildOceanDressing() {
  const bubbles = [];
  const rng = makeSeededRng(4242);
  for (let i = 0; i < 26; i++) {
    const left = Math.floor(rng() * 1260);
    const size = 4 + Math.floor(rng() * 12);
    const top = Math.floor(rng() * 440);
    bubbles.push(`<span class="bubble" style="left:${left}px;top:${top}px;width:${size}px;height:${size}px"></span>`);
  }
  el('ocean-bubbles').innerHTML = bubbles.join('');
  el('ocean-whale-silhouette').innerHTML = `<svg viewBox="0 0 300 90"><path d="M8 48 Q90 12 210 34 L286 14 L268 48 L286 78 L206 60 Q90 82 8 48Z" fill="#0a1c38" opacity=".55"/><circle cx="40" cy="46" r="3" fill="#39e6d6" opacity=".5"/></svg>`;
  el('ocean-seabed-silhouette').innerHTML = `<svg viewBox="0 0 1280 60" preserveAspectRatio="none"><path d="M0 60 L0 38 Q160 18 320 34 Q520 52 700 30 Q900 10 1080 30 Q1200 42 1280 34 L1280 60Z" fill="#04101f"/></svg>`;
}

function bindStaticControls() {
  el('begin-descent-button').addEventListener('click', () => { ensureAudioContext(); startCampaign(); });
  el('reveal-button').addEventListener('click', onRevealClicked);
  el('undo-button').addEventListener('click', onUndoClicked);
  el('hint-button').addEventListener('click', onHintClicked);
  el('sound-toggle').addEventListener('click', toggleSound);
  el('rules-open').addEventListener('click', () => { el('screen-rules').style.display = 'flex'; });
  el('rules-close').addEventListener('click', () => { el('screen-rules').style.display = 'none'; });
  el('next-duel-button').addEventListener('click', advanceToNextDuel);
  el('dive-again-button').addEventListener('click', startCampaign);
  el('crown-again-button').addEventListener('click', startCampaign);
  document.addEventListener('keydown', onKeyDown);
  // Buttons keep focus after a click, which would let Enter/Space re-trigger
  // them mid-keyboard-play; hand focus back to the stage after every click.
  document.addEventListener('click', (event) => {
    if (event.target instanceof HTMLElement && event.target.closest('button')) {
      event.target.closest('button').blur();
    }
  });
  window.addEventListener('resize', fitStageToWindow);
}

function bootGame() {
  buildOceanDressing();
  bindStaticControls();
  el('screen-rules').style.display = 'none';
  fitStageToWindow();
  renderAll();
}

document.addEventListener('DOMContentLoaded', bootGame);
