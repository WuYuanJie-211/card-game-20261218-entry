// BRINECROWN v2 screenshot scenes behind ?shot=clash|title|win|loss. Each
// scene seeds a real duel state through the engine, so every number on the
// frame is produced by the same power math the game plays with.

function seedCampaignForShot(duelIndex, relicIds, deckIds) {
  G.campaign = {
    duelIndex,
    relics: relicIds.slice(),
    deck: deckIds.slice(),
    totalRounds: 0,
    duelsWon: duelIndex,
  };
}

// Cover: round 4 of duel 3/8 vs Morrow, staged for an exact lethal sweep.
// SURFACE Snapjaw 3+2 counter+1 SCHOOL+1 current = 7 vs Kelp Sprite 3+1 rival
// PINCER = 4 -> margin 3 + counter dmg 2 (Siren's Scale) = 5.
// REEF Glimmer Eel 5+2+1 = 8 vs Razor Maw 4+1 = 5 -> margin 3 + 2 = 5.
// TRENCH Anchor Kelp 6+1 = 7 vs Reefback Turtle 4+1 = 5 -> margin 2 = 2.
// 5 + 5 + 2 + 4 SWEEP = 16 = Morrow's remaining LIFE. Tide 1+2+3 = 6 spent.
function stageClashCoverShot() {
  seedCampaignForShot(2, ['sirens-scale', 'second-wind'], PLAYER_STARTER_DECK);
  const state = createDuelState('morrow', G.campaign.deck, G.campaign.relics, 777001);
  state.round = 4;
  state.roundsPlayed = 4;
  state.rivalLife = 16;
  state.playerLife = 24;
  state.staged = ['snapjaw', 'glimmer-eel', 'anchor-kelp'];
  state.rivalStaged = [['kelp-sprite'], ['razor-maw'], ['reefback-turtle']];
  state.playerHand = ['barbed-hook', 'mirror-shoal'];
  state.playerDeck = ['needlefish', 'driftpod', 'lantern-jelly', 'ink-squid', 'ray-of-dusk'];
  state.playerDiscard = ['snapjaw', 'pincer-crab', 'driftpod', 'kelp-sprite', 'tidepool-clam', 'seahorse-herald', 'reefback-turtle', 'mirror-shoal'];
  state.rivalHand = ['bloodfin', 'sargasso-veil'];
  state.rivalDeck = ['angler-queen', 'drowned-star', 'ink-squid', 'barbed-hook'];
  state.rivalDiscard = ['glimmer-eel', 'lantern-jelly', 'seahorse-herald', 'driftpod', 'kelp-sprite', 'tidepool-clam', 'ray-of-dusk', 'snapjaw', 'needlefish'];
  state.tideMax = 6;
  state.tide = 0;
  state.phase = 'staging';
  G.duel = state;
  G.focusLane = 1;
  G.stagingHistory = [0, 1, 2];
  G.soundOn = true;
  G.screen = 'clash';
  renderAll();
}

function stageTitleShot() {
  seedCampaignForShot(0, [], PLAYER_STARTER_DECK);
  G.duel = createDuelState('morrow', PLAYER_STARTER_DECK, [], 777002);
  G.soundOn = true;
  G.screen = 'title';
  renderAll();
}

// Win: duel 3 just swept, relic draft open, campaign map shows 2 won + current.
function stageWinShot() {
  seedCampaignForShot(2, ['sirens-scale', 'second-wind'], PLAYER_STARTER_DECK);
  const state = createDuelState('morrow', G.campaign.deck, G.campaign.relics, 777003);
  state.round = 5;
  state.roundsPlayed = 5;
  state.rivalLife = 0;
  state.playerLife = 21;
  state.sweepLastRound = true;
  state.phase = 'won';
  G.duel = state;
  G.campaign.duelsWon = 3;
  G.campaign.totalRounds = 14;
  G.draft = {
    step: 'relic',
    relicChoices: ['tideglass-lens', 'barnacle-plate', 'current-bell'],
    pickedRelic: null,
  };
  G.soundOn = true;
  G.screen = 'win';
  renderAll();
}

// Loss: Grosk keeps 9 LIFE in duel 5 after 7 rounds.
function stageLossShot() {
  seedCampaignForShot(4, ['sirens-scale', 'second-wind', 'tideglass-lens', 'deep-net'],
    PLAYER_STARTER_DECK);
  const state = createDuelState('grosk', G.campaign.deck, G.campaign.relics, 777004);
  state.round = 7;
  state.roundsPlayed = 7;
  state.rivalLife = 9;
  state.playerLife = 0;
  state.phase = 'lost';
  G.duel = state;
  G.campaign.totalRounds = 26;
  G.soundOn = true;
  G.screen = 'loss';
  renderAll();
}

function applyShotFromUrl() {
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (shot === 'clash') stageClashCoverShot();
  else if (shot === 'title') stageTitleShot();
  else if (shot === 'win') stageWinShot();
  else if (shot === 'loss') stageLossShot();
}

document.addEventListener('DOMContentLoaded', () => {
  applyShotFromUrl();
  if (typeof window !== 'undefined') {
    window.__brine = { G, simulateAiVsAiDuel, computeKillChain };
  }
});
