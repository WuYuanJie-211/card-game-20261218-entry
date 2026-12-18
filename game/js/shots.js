// BRINECROWN screenshot states: ?shot=clash|title|win|loss (seeded, render-only).
(function () {
  'use strict';
  var D = window.BrineData, U = window.BrineUI, S = U.S;
  var shot = new URLSearchParams(window.location.search).get('shot');
  if (!shot) return;

  function base() {
    S.relics = {}; S.shield = 0; S.snapshots = []; S.selected = -1;
    S.lastResult = null; S.winChipDuel = null; S.relicChoices = []; S.relicPicked = null;
    S.killing = null; S.screen = 'play';
    U.hideOverlays();
    document.getElementById('table').className = '';
  }

  function loadClash() {
    base();
    S.duelIdx = 2; // Duel 3/8
    S.captain = D.CAPTAINS.morrow;
    S.round = 4;
    S.yourLife = 24; S.yourMax = 30;
    S.rivalLife = 16; S.rivalMax = 30;
    S.tide = 0;
    S.placements = [U.inst('snapjaw'), U.inst('glimmer'), U.inst('anchor')];
    S.rivalPlacements = [U.inst('driftpod'), U.inst('razor'), U.inst('driftpod')];
    S.hand = [U.inst('barbed'), U.inst('mirror')];
    S.deck = ['piranha', 'razor', 'driftpod', 'nettle', 'curtain'].map(U.inst);
    S.discard = ['nettle', 'dazzle'].map(U.inst);
    S.rivalHand = ['curtain', 'nettle', 'spark'].map(U.inst);
    S.phase = 'place';
    S.revealLive = true;
    S.shotLanes = [
      { youPower: 6, rivalPower: 2, rivalFace: true, banner: { cls: 'won', text: 'WON +4' } },
      { youPower: 8, rivalPower: 4, rivalFace: true, hero: true, arrow: '\u22125 DMG', banner: { cls: 'counter', text: 'COUNTER +2' } },
      { youPower: 7, rivalPower: 2, rivalFace: true, banner: { cls: 'preview', text: '+4 SWEEP' } }
    ];
    S.tideReadOverride = {
      l1: '16 \u2192 \u22124 SURFACE \u2192 12 \u2192 \u22125 REEF \u2192 7 \u2192 \u22125 TRENCH \u2192 2 \u2192 +4 SWEEP \u2192 LETHAL',
      l2: 'REEF \u22125 = 8 vs 4 margin (+4) + Glimmer Eel counter (+1)'
    };
    S.coach = '<b>Coach:</b> Sweep it: hold the Trench and the duel is yours.';
  }

  if (shot === 'clash') {
    loadClash();
    U.render();
  } else if (shot === 'title') {
    loadClash();
    S.revealLive = false;
    S.screen = 'title';
    document.getElementById('table').className = 'dim25';
    document.getElementById('titleOverlay').classList.add('show');
    U.render();
  } else if (shot === 'win') {
    loadClash();
    S.rivalLife = 0;
    S.yourLife = 11;
    S.winChipDuel = 4;
    S.sweepWin = true;
    S.relicChoices = [D.RELICS[0], D.RELICS[1], D.RELICS[3]]; // Lens, Barbed Hook, Siren's Scale
    S.relicPicked = null;
    document.getElementById('winRibbon').textContent = 'TIDE SWEEP \u2014 DUEL WON';
    document.getElementById('winCaption').textContent = 'Captain Morrow yields the Sunken Stair.';
    document.getElementById('winSub').textContent = 'Your LIFE 11/30 \u00B7 Rival LIFE 0/30';
    document.getElementById('chooseLab').textContent = 'CHOOSE A RELIC';
    document.getElementById('table').className = 'dimmed';
    document.getElementById('winOverlay').classList.add('show');
    U.render();
  } else if (shot === 'loss') {
    base();
    S.duelIdx = 4; // Duel 5/8
    S.captain = D.CAPTAINS.grosk;
    S.round = 5;
    S.yourLife = 0; S.yourMax = 30;
    S.rivalLife = 6; S.rivalMax = 30;
    S.tide = 2;
    S.placements = [U.inst('nettle'), U.inst('glimmer'), U.inst('driftpod')];
    S.rivalPlacements = [U.inst('snapjaw'), U.inst('driftpod'), U.inst('razor')];
    S.hand = [U.inst('barbed'), U.inst('curtain'), U.inst('dazzle')];
    S.deck = ['piranha', 'razor', 'driftpod', 'nettle'].map(U.inst);
    S.discard = ['snapjaw', 'snapjaw', 'nettle'].map(U.inst);
    S.rivalHand = ['piranha', 'bloodfin'].map(U.inst);
    S.phase = 'resolved';
    S.revealLive = false;
    S.shotLanes = [
      { youPower: 4, rivalPower: 3, rivalFace: true, banner: { cls: 'won', text: 'WON +1' } },
      { youPower: 5, rivalPower: 2, rivalFace: true, banner: { cls: 'won', text: 'WON +3' } },
      { youPower: 2, rivalPower: 6, rivalFace: true, hero: true, banner: { cls: 'lost', text: 'COUNTERED \u00B7 6 DMG' } }
    ];
    S.tideReadOverride = { l1: 'TRENCH 2 vs 6 \u2192 YOU FALL', l2: '' };
    S.coach = '<b>Coach:</b> The Trench countered you. A LURE would have held it.';
    var razor = U.inst('razor');
    S.killing = { card: razor, dmg: 6, lane: 2 };
    document.getElementById('lossCardWrap').innerHTML =
      U.cardHTML(razor, 'rival', 'lane-card bigcard', { power: 6 }) + '<div class="dmgstamp">6 DMG</div>';
    document.getElementById('lossSub').textContent = "Grosk's Razor Maw hit for exactly your LIFE.";
    document.getElementById('lossTip').textContent = 'LURE \u2726 counters FANG \u25B2 \u2014 keep one in hand for the Trench.';
    document.getElementById('table').className = 'dimmed';
    document.getElementById('lossOverlay').classList.add('show');
    U.render();
  }
})();
