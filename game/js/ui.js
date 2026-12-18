// BRINECROWN UI: campaign state, rendering, input, sound.
(function () {
  'use strict';
  var D = window.BrineData, E = window.BrineEngine;
  var $ = function (id) { return document.getElementById(id); };
  var uidSeq = 1;

  function inst(id) {
    var c = D.CARDS[id];
    return { uid: uidSeq++, id: c.id, name: c.name, suit: c.suit, cost: c.cost, value: c.value, fx: c.fx, motif: c.motif };
  }
  function rng() { return Math.random(); }

  var S = {
    screen: 'title', // title | play
    duelIdx: 0, relics: {}, round: 1,
    captain: D.CAPTAINS.morrow, place: '',
    yourLife: 30, rivalLife: 30, yourMax: 30, rivalMax: 30, shield: 0,
    tide: 6, hand: [], deck: [], discard: [],
    rivalHand: [], rivalDeck: [], rivalDiscard: [],
    placements: [null, null, null], rivalPlacements: [null, null, null],
    snapshots: [], selected: -1, phase: 'place', // place | resolved
    lastResult: null, lastTaken: 0, lastSuits: [], muted: false,
    coach: '', tideReadOverride: null, shotLanes: null, revealLive: false,
    relicChoices: [], relicPicked: null, killing: null, sweepWin: false
  };

  // ---------- sound ----------
  var actx = null;
  function blip(freq, dur, type) {
    if (S.muted) return;
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.12, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + (dur || 0.12));
      o.connect(g); g.connect(actx.destination);
      o.start(); o.stop(actx.currentTime + (dur || 0.12));
    } catch (e) { /* guarded: no audio, no crash */ }
  }
  function sfx(name) {
    if (name === 'place') blip(520, 0.09, 'triangle');
    else if (name === 'reveal') { blip(330, 0.14, 'triangle'); setTimeout(function () { blip(660, 0.16, 'triangle'); }, 90); }
    else if (name === 'win') { [523, 659, 784].forEach(function (f, i) { setTimeout(function () { blip(f, 0.18, 'triangle'); }, i * 110); }); }
    else if (name === 'loss') { [392, 311, 233].forEach(function (f, i) { setTimeout(function () { blip(f, 0.2, 'sine'); }, i * 130); }); }
    else if (name === 'pick') blip(440, 0.06, 'sine');
  }

  // ---------- deck helpers ----------
  function drawCards(n) {
    var out = [];
    for (var i = 0; i < n; i++) {
      if (S.deck.length === 0) {
        if (S.discard.length === 0) break;
        S.deck = E.shuffled(S.discard, rng); S.discard = [];
      }
      out.push(S.deck.pop());
    }
    return out;
  }
  function rivalDraw(n) {
    var out = [];
    for (var i = 0; i < n; i++) {
      if (S.rivalDeck.length === 0) {
        if (S.rivalDiscard.length === 0) break;
        S.rivalDeck = E.shuffled(S.rivalDiscard, rng); S.rivalDiscard = [];
      }
      out.push(S.rivalDeck.pop());
    }
    return out;
  }
  function handTarget() { return S.relics.compass ? 6 : 5; }

  // ---------- campaign / duel flow ----------
  function startCampaign() {
    S.duelIdx = 0; S.relics = {}; S.shotLanes = null; S.tideReadOverride = null; S.revealLive = false;
    startDuel(0);
  }
  function startDuel(idx) {
    var duel = D.CAMPAIGN[idx];
    S.duelIdx = idx;
    S.captain = D.CAPTAINS[duel.captain];
    S.place = duel.place;
    S.yourMax = 30 + (S.relics.charm ? 4 : 0);
    S.yourLife = S.yourMax;
    S.rivalMax = S.captain.life + duel.lifeBonus;
    S.rivalLife = S.rivalMax;
    S.shield = S.relics.plate ? 2 : 0;
    S.deck = E.shuffled(D.STARTER.map(inst), rng);
    S.discard = []; S.hand = [];
    S.rivalDeck = E.shuffled(D.RIVAL_DECKS[duel.deck].map(inst), rng);
    S.rivalDiscard = []; S.rivalHand = [];
    S.round = 1; S.lastSuits = []; S.sweepWin = false; S.killing = null;
    S.screen = 'play';
    hideOverlays();
    $('table').className = '';
    startRound();
  }
  function startRound() {
    S.tide = 6;
    S.placements = [null, null, null];
    S.snapshots = []; S.selected = -1;
    S.phase = 'place'; S.lastResult = null; S.lastTaken = 0;
    while (S.hand.length < handTarget()) {
      var d = drawCards(1);
      if (!d.length) break;
      S.hand.push(d[0]);
    }
    while (S.rivalHand.length < (S.captain.handSize || 5)) {
      var rd = rivalDraw(1);
      if (!rd.length) break;
      S.rivalHand.push(rd[0]);
    }
    var oppModel = {
      exact: S.captain.id === 'morrow',
      rivalSweep: S.captain.sweep || 4,
      sampleHand: function () {
        var pool = E.shuffled(D.STARTER, rng);
        return pool.slice(0, 5).map(inst);
      }
    };
    var placement = E.aiPlacements(S.rivalHand, S.captain.maxCards, 6, S.lastSuits, rng, oppModel);
    S.rivalPlacements = E.placementCards(S.rivalHand, placement);
    S.coach = '<b>Coach:</b> Read the intent, then place your cards.';
    render();
  }

  function rivalKnown() {
    var lens = !!S.relics.lens;
    return S.rivalPlacements.map(function (c) {
      if (!c) return null;
      if (S.captain.id === 'morrow' || lens) return { card: c, suit: c.suit };
      return { suit: c.suit };
    });
  }
  function engineOpts() {
    return { relics: S.relics, rivalSweep: S.captain.sweep || 4 };
  }

  // ---------- placement ----------
  function placeCard(handIdx, lane) {
    if (S.phase !== 'place' || S.screen !== 'play') return false;
    var card = S.hand[handIdx];
    if (!card || S.placements[lane]) return false;
    if (card.cost > S.tide) { S.coach = '<b>Coach:</b> Not enough Tide for ' + card.name + '.'; render(); return false; }
    S.snapshots.push({ tide: S.tide, lane: lane, cardUid: card.uid, drawnUid: null });
    var placedBefore = S.placements.filter(Boolean).length;
    S.hand.splice(handIdx, 1);
    S.placements[lane] = card;
    S.tide -= card.cost;
    if (card.id === 'driftpod') S.tide += 1;
    if (card.id === 'undertow') S.tide += 2;
    if (card.id === 'bloom' && placedBefore === 1) S.tide += 1;
    if (S.tide > 9) S.tide = 9;
    if (card.id === 'spark') {
      var d = drawCards(1);
      if (d.length) { S.hand.push(d[0]); S.snapshots[S.snapshots.length - 1].drawnUid = d[0].uid; }
    }
    S.selected = -1;
    sfx('place');
    updateCoachAfterPlace();
    render();
    return true;
  }
  function undo() {
    if (S.phase !== 'place' || !S.snapshots.length) return;
    var snap = S.snapshots.pop();
    var card = S.placements[snap.lane];
    S.placements[snap.lane] = null;
    if (card) S.hand.push(card);
    if (snap.drawnUid) {
      var i = S.hand.findIndex(function (c) { return c.uid === snap.drawnUid; });
      if (i >= 0) S.deck.push(S.hand.splice(i, 1)[0]);
    }
    S.tide = snap.tide;
    sfx('pick');
    render();
  }
  function clearPlacements() { while (S.snapshots.length) undoSilent(); }
  function undoSilent() {
    var snap = S.snapshots.pop();
    var card = S.placements[snap.lane];
    S.placements[snap.lane] = null;
    if (card) S.hand.push(card);
    if (snap.drawnUid) {
      var i = S.hand.findIndex(function (c) { return c.uid === snap.drawnUid; });
      if (i >= 0) S.deck.push(S.hand.splice(i, 1)[0]);
    }
    S.tide = snap.tide;
  }

  function predicted() {
    var known = rivalKnown();
    var rival = known.map(function (k) {
      if (!k) return null;
      return k.card || { id: '__u', suit: k.suit, cost: 2, value: 4 };
    });
    return E.resolveRound(S.placements, rival, engineOpts());
  }
  function updateCoachAfterPlace() {
    var p = predicted();
    if (p.sweepYou) S.coach = '<b>Coach:</b> Sweep it: hold all three lanes and the duel tilts your way.';
    else if (S.rivalLife - p.dmgToRival <= 0) S.coach = '<b>Coach:</b> That is lethal. Reveal and finish it.';
    else if (p.dmgToRival > p.dmgToYou) S.coach = '<b>Coach:</b> Ahead on the read. Reveal when ready, or press H for the best line.';
    else S.coach = '<b>Coach:</b> Behind on the read — try H for a better line.';
  }

  function hint() {
    if (S.phase !== 'place' || S.screen !== 'play') return;
    clearPlacements();
    var best = E.bestPlacement(S.hand, rivalKnown(), 6, engineOpts());
    if (!best.placement) { render(); return; }
    // Apply lane by lane, resolving hand indices as cards leave the hand.
    var picks = [];
    best.placement.forEach(function (idx, lane) { if (idx !== null) picks.push({ uid: S.hand[idx].uid, lane: lane }); });
    picks.forEach(function (p) {
      var hi = S.hand.findIndex(function (c) { return c.uid === p.uid; });
      if (hi >= 0) placeCardSilent(hi, p.lane);
    });
    var cards = E.placementCards(S.placements.map(function (c) { return c; }), [0, 1, 2].map(function (i) { return S.placements[i] ? i : null; }));
    var names = [];
    S.placements.forEach(function (c, lane) { if (c) names.push(c.name + ' \u2192 ' + D.LANES[lane]); });
    var p2 = predicted();
    S.coach = '<b>Hint:</b> ' + names.join(' · ') + ' — predicted ' + (p2.dmgToRival - p2.dmgToYou >= 0 ? '+' : '') + (p2.dmgToRival - p2.dmgToYou) + ' damage.' + (p2.sweepYou ? ' Sweep live.' : '');
    sfx('pick');
    render();
  }
  function placeCardSilent(handIdx, lane) {
    var card = S.hand[handIdx];
    if (!card || S.placements[lane] || card.cost > S.tide) return;
    S.snapshots.push({ tide: S.tide, lane: lane, cardUid: card.uid, drawnUid: null });
    var placedBefore = S.placements.filter(Boolean).length;
    S.hand.splice(handIdx, 1);
    S.placements[lane] = card;
    S.tide -= card.cost;
    if (card.id === 'driftpod') S.tide += 1;
    if (card.id === 'undertow') S.tide += 2;
    if (card.id === 'bloom' && placedBefore === 1) S.tide += 1;
    if (S.tide > 9) S.tide = 9;
    if (card.id === 'spark') {
      var d = drawCards(1);
      if (d.length) { S.hand.push(d[0]); S.snapshots[S.snapshots.length - 1].drawnUid = d[0].uid; }
    }
  }

  // ---------- reveal ----------
  function reveal() {
    if (S.screen !== 'play') return;
    if (S.phase === 'resolved') { S.round++; startRound(); return; }
    if (!S.placements.some(Boolean)) return;
    var res = E.resolveRound(S.placements, S.rivalPlacements, engineOpts());
    S.lastResult = res;
    S.phase = 'resolved';
    S.sweepWin = res.sweepYou;
    // damage with Barnacle Plate shield
    var toYou = res.dmgToYou;
    if (S.shield > 0 && toYou > 0) {
      var absorbed = Math.min(S.shield, toYou);
      S.shield -= absorbed; toYou -= absorbed;
    }
    S.lastTaken = toYou;
    S.rivalLife -= res.dmgToRival;
    S.yourLife -= toYou;
    // killing card: lane with max damage to you
    var killLane = -1, killDmg = 0;
    res.lanes.forEach(function (l, i) { if (l.dmgToYou > killDmg) { killDmg = l.dmgToYou; killLane = i; } });
    if (killLane >= 0) S.killing = { card: S.rivalPlacements[killLane], dmg: killDmg, lane: killLane };
    // draws
    for (var i = 0; i < res.drawsYou; i++) { var d = drawCards(1); if (d.length) S.hand.push(d[0]); }
    for (var j = 0; j < res.drawsRival; j++) { var rd = rivalDraw(1); if (rd.length) S.rivalHand.push(rd[0]); }
    // discard placed cards
    S.lastSuits = S.placements.filter(Boolean).map(function (c) { return c.suit; });
    S.placements.forEach(function (c) { if (c) S.discard.push(c); });
    S.rivalPlacements.forEach(function (c, i2) {
      if (c) {
        S.rivalDiscard.push(c);
        var hi = S.rivalHand.findIndex(function (h) { return h.uid === c.uid; });
        if (hi >= 0) S.rivalHand.splice(hi, 1);
      }
    });
    sfx('reveal');
    if (res.dmgToRival > 0 || res.dmgToYou > 0) setTimeout(function () { sfx(res.dmgToRival >= res.dmgToYou ? 'win' : 'loss'); }, 180);
    if (S.rivalLife <= 0) { S.rivalLife = 0; setTimeout(showWin, 650); }
    else if (S.yourLife <= 0) { S.yourLife = 0; setTimeout(showLoss, 650); }
    else {
      S.coach = '<b>Coach:</b> ' + (res.sweepYou ? 'TIDE SWEEP! +' + res.sweepDmgYou + ' bonus damage.' :
        res.sweepRival ? 'Rival sweep — brace for the next round.' :
        'Dealt ' + res.dmgToRival + ', took ' + toYou + '. Next round when ready.');
    }
    render();
  }

  // ---------- overlays ----------
  function hideOverlays() {
    ['titleOverlay', 'rulesOverlay', 'winOverlay', 'crownOverlay', 'lossOverlay'].forEach(function (id) { $(id).classList.remove('show'); });
  }
  function showTitle() {
    S.screen = 'title';
    hideOverlays();
    $('titleOverlay').classList.add('show');
    $('table').className = 'dim25';
    render();
  }
  function showWin() {
    sfx('win');
    if (S.duelIdx >= 7) {
      hideOverlays();
      $('table').className = 'dimmed';
      $('crownSub').textContent = 'Eight duels down. Relics carried: ' + Object.keys(S.relics).length + '. Final LIFE ' + Math.max(0, S.yourLife) + '/' + S.yourMax + '.';
      $('crownOverlay').classList.add('show');
      render();
      return;
    }
    var unowned = D.RELICS.filter(function (r) { return !S.relics[r.id]; });
    S.relicChoices = E.shuffled(unowned, rng).slice(0, 3);
    S.relicPicked = null;
    $('winRibbon').textContent = S.sweepWin ? 'TIDE SWEEP — DUEL WON' : 'DUEL WON';
    $('winCaption').textContent = S.captain.yieldLine;
    $('winSub').textContent = 'Your LIFE ' + Math.max(0, S.yourLife) + '/' + S.yourMax + ' · Next: ' + D.CAPTAINS[D.CAMPAIGN[S.duelIdx + 1].captain].name + ' at ' + D.CAMPAIGN[S.duelIdx + 1].place + '.';
    $('chooseLab').textContent = S.relicChoices.length ? 'CHOOSE A RELIC' : 'THE COURT RESTS — DESCEND';
    hideOverlays();
    $('table').className = 'dimmed';
    $('winOverlay').classList.add('show');
    render();
  }
  function showLoss() {
    sfx('loss');
    var k = S.killing;
    var wrap = $('lossCardWrap');
    if (k && k.card) {
      wrap.innerHTML = cardHTML(k.card, 'rival', 'lane-card bigcard', null) + '<div class="dmgstamp">' + k.dmg + ' DMG</div>';
      $('lossSub').textContent = S.captain.name + "'s " + k.card.name + ' hit for ' + k.dmg + ' — your LIFE is gone.';
      var counterSuit = { FANG: 'LURE', KELP: 'FANG', LURE: 'KELP' }[k.card.suit];
      $('lossTip').textContent = 'Tip: ' + counterSuit + ' ' + D.SUITS[counterSuit].glyph + ' counters ' + k.card.suit + ' ' + D.SUITS[k.card.suit].glyph + ' — keep one in hand for the ' + D.LANES[k.lane].charAt(0) + D.LANES[k.lane].slice(1).toLowerCase() + '.';
    } else {
      wrap.innerHTML = '';
      $('lossSub').textContent = S.captain.name + ' takes the duel at ' + S.place + '.';
      $('lossTip').textContent = 'Tip: press H — the hint searches every legal placement.';
    }
    hideOverlays();
    $('table').className = 'dimmed';
    $('lossOverlay').classList.add('show');
    render();
  }

  // ---------- card HTML ----------
  function cardHTML(card, owner, cls, powInfo) {
    var Sui = D.SUITS[card.suit];
    var pow = (powInfo && cls.indexOf('bigcard') >= 0) ? '<span class="powtag">PWR ' + powInfo.power + '</span>' : '';
    return '<div class="card ' + owner + ' ' + cls + '">' +
      '<span class="cost">' + card.cost + '</span>' + pow +
      '<div class="valrow"><span class="val" style="color:' + Sui.color + '">' + card.value + '</span><span class="suitg" style="color:' + Sui.color + '">' + Sui.glyph + '</span></div>' +
      '<div class="art">' + D.motif(card.motif, Sui.color) + '</div>' +
      '<div class="cname">' + card.name + '</div>' +
      '<div class="fx">' + card.fx + '</div>' +
      '<span class="owner-tag">' + (owner === 'you' ? 'YOU' : 'RIVAL') + '</span></div>';
  }
  function backHTML(suit) {
    var mark = suit ? D.SUITS[suit].glyph : '?';
    var col = suit ? D.SUITS[suit].color : '#FF5A7A';
    return '<div class="card rival lane-card back"><span class="backmark" style="color:' + col + '">' + mark + '</span></div>';
  }

  // ---------- render ----------
  function render() {
    // top bar
    var chipDuel = (S.winChipDuel !== undefined && S.winChipDuel !== null) ? S.winChipDuel : (S.duelIdx + 1);
    $('campaignChip').textContent = 'THE DESCENT · DUEL ' + chipDuel + '/8';
    $('roundBadge').textContent = 'ROUND ' + S.round;
    var rc = $('relicChips'); rc.innerHTML = '';
    D.RELICS.forEach(function (r) {
      if (S.relics[r.id]) {
        var s = document.createElement('span');
        s.className = 'relic-chip'; s.textContent = r.name; s.title = r.fx;
        rc.appendChild(s);
      }
    });
    var backs = $('rivalBacks'); backs.innerHTML = '';
    for (var b = 0; b < Math.min(6, S.rivalHand.length); b++) {
      var bd = document.createElement('span'); bd.className = 'rback'; bd.textContent = '\u2726'; backs.appendChild(bd);
    }
    $('muteBtn').textContent = S.muted ? 'MUTED' : 'SOUND ON';

    // left
    $('rivalPortrait').innerHTML = D.portrait(S.captain.portrait);
    $('rivalName').textContent = S.captain.name;
    $('rivalTitle').textContent = S.captain.title;
    $('rivalStyle').textContent = S.captain.style;
    $('rivalLifeNum').textContent = Math.max(0, S.rivalLife);
    $('rivalLifeOf').textContent = '/ ' + S.rivalMax;
    $('rivalLifeBar').style.width = Math.max(0, S.rivalLife / S.rivalMax * 100) + '%';
    $('yourLifeNum').textContent = Math.max(0, S.yourLife);
    $('yourLifeOf').textContent = '/ ' + S.yourMax;
    $('yourLifeBar').style.width = Math.max(0, S.yourLife / S.yourMax * 100) + '%';
    $('shieldNote').textContent = S.shield > 0 ? 'Barnacle Plate: blocks ' + S.shield : '';
    $('deckCount').textContent = S.deck.length;
    $('discardCount').textContent = S.discard.length;

    renderLanes();
    renderHand();
    renderIntent();
    renderWheelCombos();
    renderTide();

    $('coachLine').innerHTML = S.coach;
    var btn = $('revealBtn');
    if (S.revealLive) { btn.disabled = false; btn.innerHTML = '<span>REVEAL</span><span class="btn-sub">SPACE \u00B7 resolve round</span>'; }
    else if (S.phase === 'resolved') { btn.disabled = false; btn.innerHTML = '<span>NEXT ROUND</span><span class="btn-sub">SPACE \u00B7 next round</span>'; }
    else if (S.placements.some(Boolean)) { btn.disabled = false; btn.innerHTML = '<span>REVEAL</span><span class="btn-sub">SPACE \u00B7 resolve round</span>'; }
    else { btn.disabled = true; btn.textContent = 'PLACE A CARD'; }
    $('undoBtn').disabled = !(S.phase === 'place' && S.snapshots.length);
    $('hintBtn').disabled = S.phase !== 'place';

    // relic choices
    var row = $('relicRow'); row.innerHTML = '';
    S.relicChoices.forEach(function (r, i) {
      var div = document.createElement('div');
      div.className = 'relic-card' + (i === 1 ? ' mid' : '') + (S.relicPicked === r.id ? ' selected' : '');
      div.innerHTML = '<div class="ric">' + D.motif(r.icon, '#F5B93F') + '</div><div class="rnm">' + r.name + '</div><div class="rfx">' + r.fx + '</div>';
      div.addEventListener('click', function () { S.relicPicked = r.id; sfx('pick'); render(); });
      row.appendChild(div);
    });
    $('descendBtn').textContent = 'DESCEND';
  }

  function lanePowers() {
    if (S.shotLanes) return null;
    if (S.phase === 'resolved' && S.lastResult) return S.lastResult.powers;
    var known = rivalKnown();
    var rival = known.map(function (k) { return k ? (k.card || { id: '__u', suit: k.suit, cost: 2, value: 4 }) : null; });
    return E.powers(S.placements, rival, engineOpts());
  }

  function renderLanes() {
    var wrap = $('lanes'); wrap.innerHTML = '';
    var pw = lanePowers();
    var pred = S.shotLanes ? null : predicted();
    for (var i = 0; i < 3; i++) {
      var lane = document.createElement('div');
      lane.className = 'lane' + ((S.shotLanes && S.shotLanes[i] && S.shotLanes[i].hero) ? ' hero' : '');
      var yCard = S.placements[i], rCard = S.rivalPlacements[i];
      var yp = null, rp = null;
      if (S.shotLanes && S.shotLanes[i]) { yp = S.shotLanes[i].youPower; rp = S.shotLanes[i].rivalPower; }
      else if (pw) { yp = pw.you[i] ? pw.you[i].power : null; rp = pw.rival[i] ? pw.rival[i].power : null; }
      var html = '<div class="lane-head">' + D.LANES[i] + '</div>';
      html += '<div class="scorepills"><span class="scorepill you">YOU <span class="n">' + (yp === null ? '–' : yp) + '</span></span><span class="vs-swords">\u2694</span><span class="scorepill rival"><span class="n">' + (rp === null ? '–' : rp) + '</span> RIVAL</span></div>';
      html += '<div class="lane-cards">';
      // your side
      if (yCard) {
        var yPow = null;
        if (S.shotLanes && S.shotLanes[i]) yPow = { power: S.shotLanes[i].youPower };
        else if (pw && pw.you[i] && (S.phase === 'resolved' || pw.you[i].counter || pw.you[i].combo)) yPow = pw.you[i];
        html += cardHTML(yCard, 'you', 'lane-card', yPow);
      } else {
        var click = (S.phase === 'place' && S.selected >= 0);
        html += '<div class="slot' + (click ? ' clickable' : '') + '" data-lane="' + i + '">' + (click ? 'PLACE HERE' : 'YOUR CARD') + '</div>';
      }
      html += '<div class="vs-emblem">VS</div>';
      // rival side
      if (rCard) {
        var known = rivalKnown()[i];
        var showFace = S.phase === 'resolved' || (known && known.card) || (S.shotLanes && S.shotLanes[i] && S.shotLanes[i].rivalFace);
        if (showFace) {
          var rPow = null;
          if (S.shotLanes && S.shotLanes[i]) rPow = { power: S.shotLanes[i].rivalPower };
          else if (pw && pw.rival[i] && S.phase === 'resolved') rPow = pw.rival[i];
          html += cardHTML(rCard, 'rival', 'lane-card', rPow);
        } else {
          html += backHTML(rCard.suit);
        }
      } else {
        html += '<div class="slot">NO CARD</div>';
      }
      // damage arrow
      var arrow = null;
      if (S.shotLanes && S.shotLanes[i] && S.shotLanes[i].arrow) arrow = S.shotLanes[i].arrow;
      else if (S.phase === 'resolved' && S.lastResult) {
        var lr = S.lastResult.lanes[i];
        if (lr.dmgToRival > 0) arrow = '\u2212' + lr.dmgToRival + ' DMG';
      }
      if (arrow) html += '<div class="dmg-arrow">' + arrow + '</div>';
      html += '</div>';
      // banner
      html += '<div class="banner-slot">' + bannerFor(i, pred) + '</div>';
      lane.innerHTML = html;
      wrap.appendChild(lane);
    }
    // slot clicks
    wrap.querySelectorAll('.slot.clickable').forEach(function (el) {
      el.addEventListener('click', function () {
        if (S.selected >= 0) placeCard(S.selected, Number(el.getAttribute('data-lane')));
      });
    });
  }

  function bannerFor(i, pred) {
    if (S.shotLanes && S.shotLanes[i] && S.shotLanes[i].banner) {
      var b = S.shotLanes[i].banner;
      return '<span class="banner ' + b.cls + '">' + b.text + '</span>';
    }
    if (S.phase === 'resolved' && S.lastResult) {
      var lr = S.lastResult.lanes[i];
      var y = S.placements[i];
      if (lr.counterYou && y) return '<span class="banner counter">COUNTER +' + (y.id === 'mirror' ? 3 : 2) + (lr.dmgToRival ? ' · WON +' + lr.dmgToRival : '') + '</span>';
      if (lr.counterRival) return '<span class="banner lost">COUNTERED · LOST \u2212' + lr.dmgToYou + '</span>';
      if (lr.winner === 'you') return '<span class="banner won">WON +' + lr.dmgToRival + '</span>';
      if (lr.winner === 'rival') return '<span class="banner lost">LOST \u2212' + lr.dmgToYou + '</span>';
      if (lr.winner === 'tie') return '<span class="banner tie">TIED — NO DAMAGE</span>';
      return '';
    }
    // preview: sweep tag on TRENCH when sweep predicted
    if (pred && pred.sweepYou && i === 2 && S.placements[i]) {
      return '<span class="banner preview">+' + pred.sweepDmgYou + ' SWEEP</span>';
    }
    if (pred && S.placements[i]) {
      var pl = pred.lanes[i];
      if (pl.counterYou) return '<span class="banner preview">COUNTER LIVE</span>';
    }
    return '';
  }

  function renderHand() {
    var wrap = $('hand'); wrap.innerHTML = '';
    if (!S.hand.length) { wrap.innerHTML = '<div class="hand-empty">HAND EMPTY — REVEAL TO CONTINUE</div>'; return; }
    S.hand.forEach(function (card, i) {
      var div = document.createElement('div');
      div.innerHTML = cardHTML(card, 'you', 'hand-card', null);
      var el = div.firstChild;
      if (i === S.selected) el.classList.add('selected');
      if (S.phase === 'place' && card.cost > S.tide) el.classList.add('unaffordable');
      el.addEventListener('click', function () {
        if (S.phase !== 'place') return;
        S.selected = (S.selected === i ? -1 : i);
        sfx('pick');
        render();
      });
      wrap.appendChild(el);
    });
  }

  function renderIntent() {
    $('intentTitle').textContent = 'INTENT \u2014 ' + S.captain.style;
    var body = $('intentBody');
    if (S.captain.id === 'morrow') {
      body.innerHTML = '<div class="intent-line">Rival cards face-up in lanes</div>';
      return;
    }
    var line = '';
    if (S.captain.id === 'undertow') {
      line = E.announcedCombo(S.rivalPlacements) + ' announced \u00B7 SWEEP +6' + (S.relics.lens ? ' \u00B7 values revealed' : ' \u00B7 values hidden');
    } else {
      line = S.relics.lens ? 'Tideglass Lens reveals the ? values.' : 'Suits shown, values hidden.';
    }
    var known = rivalKnown();
    var chips = '';
    for (var i = 0; i < 3; i++) {
      var k = known[i];
      if (!k) continue;
      var col = D.SUITS[k.suit].color;
      chips += '<span class="intent-chip" style="border-color:' + col + ';color:' + col + '">' + D.LANES[i] + ' ' + D.SUITS[k.suit].glyph + ' ' + k.suit + (k.card ? ' ' + k.card.value : '') + '</span>';
    }
    if (!chips) chips = '<span class="intent-chip">NO COMMITMENT</span>';
    body.innerHTML = '<div class="intent-line"><span class="dim">' + line + '</span></div><div class="intent-chips">' + chips + '</div>';
  }

  function activeCounter() {
    if (S.shotLanes) {
      for (var i = 0; i < 3; i++) {
        var sl = S.shotLanes[i];
        if (sl && sl.hero && S.placements[i] && S.rivalPlacements[i]) {
          if (E.counters(S.placements[i], S.rivalPlacements[i])) return { from: S.placements[i].suit, to: S.rivalPlacements[i].suit };
          if (E.counters(S.rivalPlacements[i], S.placements[i])) return { from: S.rivalPlacements[i].suit, to: S.placements[i].suit };
          return { from: S.placements[i].suit, to: S.rivalPlacements[i].suit };
        }
      }
    }
    var pw = lanePowers();
    if (pw) {
      for (var j = 0; j < 3; j++) if (pw.you[j] && pw.you[j].counter) return { from: S.placements[j].suit, to: S.rivalPlacements[j].suit };
      for (var k = 0; k < 3; k++) if (pw.rival[k] && pw.rival[k].counter) return { from: S.rivalPlacements[k].suit, to: S.placements[k].suit };
    }
    return { from: null, to: null };
  }

  function renderWheelCombos() {
    var ac = activeCounter();
    $('wheel').innerHTML = D.wheelSVG(ac.from, ac.to);
    var wc = $('wheelCounter');
    wc.textContent = ac.from ? 'COUNTER LIVE: ' + ac.from + ' \u2192 ' + ac.to : 'COUNTER +2';
    wc.classList.toggle('live', !!ac.from);
    var tags = [];
    if (S.shotLanes) {
      var counts = {};
      S.placements.forEach(function (c) { if (c) counts[c.suit] = (counts[c.suit] || 0) + 1; });
      if (Object.keys(counts).length === 3) tags.push('SCHOOL');
      if (Object.keys(counts).some(function (s) { return counts[s] >= 2; })) tags.push('PINCER');
      if (S.shotLanes.every(function (sl) { return sl && sl.youPower > sl.rivalPower; })) tags.push('TIDE SWEEP');
    } else {
      var pw = lanePowers();
      if (pw) tags = pw.youTags.slice();
      var p = (S.phase === 'resolved' && S.lastResult) ? S.lastResult : predicted();
      if (p.sweepYou) tags.push('TIDE SWEEP');
      var lucky = false;
      p.lanes.forEach(function (l, i) { if (l.winner === 'you' && S.placements[i] && S.placements[i].cost === 1) lucky = true; });
      if (lucky) tags.push('LUCKY DIP');
    }
    var list = $('comboList'); list.innerHTML = '';
    D.COMBOS.forEach(function (c) {
      var active = tags.indexOf(c[0]) >= 0;
      var div = document.createElement('div');
      div.className = 'combo-row' + (active ? ' active' : '');
      div.innerHTML = '<b>' + c[0] + '</b> <span class="ctext">\u2014 ' + c[1] + '</span>' + (active ? '<span class="combo-tag">ACTIVE</span>' : '');
      list.appendChild(div);
    });
  }

  // Bonus-damage components of a player card's win, for the kill-chain
  // explanation line. Mirrors the engine's winBonus breakdown.
  function bonusParts(card, foe) {
    var parts = [];
    if (!card) return parts;
    var ctr = E.counters(card, foe);
    if (card.id === 'barbed') parts.push(card.name + ' (+1)');
    if (card.id === 'leviathan') parts.push(card.name + ' (+2)');
    if ((card.id === 'snapjaw' || card.id === 'glimmer') && ctr) parts.push(card.name + ' counter (+1)');
    if (card.id === 'starlure' && ctr) parts.push(card.name + ' counter (+2)');
    if (S.relics.scale && card.suit === 'LURE' && ctr) parts.push("Siren's Scale (+1)");
    return parts;
  }

  // Kill chain: rival LIFE walked down lane by lane in resolve order, then
  // the sweep, ending LETHAL or the surviving life. Line 2 explains any
  // bonus-damage component, else the damage coming back at you.
  function chainFor(p, startRival, startYou, takenYou) {
    var parts = [String(startRival)], life = startRival, expl = [], lethal = false;
    for (var i = 0; i < 3; i++) {
      var l = p.lanes[i], d = l.dmgToRival;
      if (!(d > 0)) continue;
      life -= d;
      parts.push('\u2212' + d + ' ' + D.LANES[i]);
      var y = S.placements[i];
      if (l.winner === 'you' && y) {
        var bp = bonusParts(y, S.rivalPlacements[i]);
        if (bp.length) {
          if (l.rivalPower === null) expl.push(D.LANES[i] + ' \u2212' + d + ' = unopposed ' + l.youPower + ' + ' + bp.join(' + '));
          else expl.push(D.LANES[i] + ' \u2212' + d + ' = ' + l.youPower + ' vs ' + l.rivalPower + ' margin (+' + (l.youPower - l.rivalPower) + ') + ' + bp.join(' + '));
        }
      } else if (l.winner === 'rival' && y) {
        expl.push(D.LANES[i] + ' \u2212' + d + ' = ' + y.name + ' lose-lane effect');
      }
      if (life <= 0) { parts.push('LETHAL'); lethal = true; break; }
      parts.push(String(life));
    }
    if (!lethal && p.sweepYou) {
      life -= p.sweepDmgYou;
      parts.push('+' + p.sweepDmgYou + ' SWEEP');
      parts.push(life <= 0 ? 'LETHAL' : String(life));
      if (life <= 0) lethal = true;
    }
    var l1 = parts.length === 1 ? startRival + ' \u2192 no lane damage \u2192 ' + startRival : parts.join(' \u2192 ');
    var l2 = expl.join(' \u00B7 ');
    var youFall = startYou - takenYou <= 0;
    if (!l2 && takenYou > 0) {
      l2 = 'Rival hits you for ' + takenYou + ' \u2014 your LIFE ' + startYou + ' \u2192 ' + (youFall ? '0 \u00B7 YOU FALL' : (startYou - takenYou));
      if (p.sweepRival) l2 += ' (incl. rival SWEEP +' + p.sweepDmgRival + ')';
    } else if (l2 && youFall) {
      l2 += ' \u00B7 YOU FALL: rival deals ' + takenYou;
    }
    return { l1: l1, l2: l2, lethal: lethal || youFall };
  }

  function fitLine(el, basePx, minPx) {
    var size = basePx;
    el.style.fontSize = size + 'px';
    while (el.scrollWidth > el.clientWidth && size > minPx) {
      size -= 0.5;
      el.style.fontSize = size + 'px';
    }
  }

  function renderTide() {
    $('tideNum').textContent = S.tide + '/6';
    var pips = $('tidePips'); pips.innerHTML = '';
    for (var i = 0; i < 6; i++) {
      var p = document.createElement('span');
      p.className = 'pip' + (i < Math.min(6, S.tide) ? ' on' : '');
      pips.appendChild(p);
    }
    var read = $('tideRead'), txt = $('tideReadText'), sub = $('tideReadSub');
    var l1, l2, lethal;
    if (S.tideReadOverride) {
      l1 = S.tideReadOverride.l1; l2 = S.tideReadOverride.l2 || '';
      lethal = /LETHAL|YOU FALL/.test(l1);
    } else if (!S.placements.some(Boolean) && S.phase !== 'resolved') {
      l1 = 'Place cards to preview the clash.'; l2 = ''; lethal = false;
    } else {
      var res = S.phase === 'resolved' && S.lastResult;
      var p2 = res ? S.lastResult : predicted();
      var startRival = res ? S.rivalLife + p2.dmgToRival : S.rivalLife;
      var taken = res ? S.lastTaken : Math.max(0, p2.dmgToYou - S.shield);
      var startYou = res ? S.yourLife + taken : S.yourLife;
      var ch = chainFor(p2, startRival, startYou, taken);
      l1 = ch.l1; l2 = ch.l2; lethal = ch.lethal;
    }
    txt.innerHTML = l1.replace('LETHAL', '<span class="lethal-word">LETHAL</span>').replace('YOU FALL', '<span class="lethal-word">YOU FALL</span>');
    sub.textContent = l2;
    sub.style.display = l2 ? '' : 'none';
    fitLine(txt, 15, 11);
    if (l2) fitLine(sub, 12.5, 9.5);
    read.classList.toggle('lethal', lethal);
  }

  // ---------- input ----------
  function bind() {
    $('revealBtn').addEventListener('click', reveal);
    $('undoBtn').addEventListener('click', undo);
    $('hintBtn').addEventListener('click', hint);
    $('muteBtn').addEventListener('click', function () { S.muted = !S.muted; render(); });
    $('beginBtn').addEventListener('click', function () { sfx('win'); startCampaign(); });
    $('howBtn').addEventListener('click', function () { $('rulesOverlay').classList.add('show'); });
    $('rulesCloseBtn').addEventListener('click', function () { $('rulesOverlay').classList.remove('show'); });
    $('descendBtn').addEventListener('click', function () {
      if (S.relicChoices.length && !S.relicPicked) { S.relicPicked = S.relicChoices[Math.min(1, S.relicChoices.length - 1)].id; }
      if (S.relicPicked) S.relics[S.relicPicked] = true;
      S.winChipDuel = null;
      startDuel(S.duelIdx + 1);
    });
    $('diveAgainBtn').addEventListener('click', function () { S.winChipDuel = null; startCampaign(); });
    $('lossTitleBtn').addEventListener('click', showTitle);
    $('crownAgainBtn').addEventListener('click', startCampaign);
    $('crownTitleBtn').addEventListener('click', showTitle);
    document.addEventListener('keydown', function (e) {
      if (S.screen !== 'play') return;
      var k = e.key.toLowerCase();
      if (k >= '1' && k <= '6') {
        var idx = Number(k) - 1;
        if (idx < S.hand.length && S.phase === 'place') { S.selected = idx; sfx('pick'); render(); }
      } else if (k === 'q' || k === 'w' || k === 'e') {
        var lane = k === 'q' ? 0 : k === 'w' ? 1 : 2;
        if (S.selected >= 0) placeCard(S.selected, lane);
      } else if (k === ' ') { e.preventDefault(); reveal(); }
      else if (k === 'u') undo();
      else if (k === 'h') hint();
      else if (k === 'm') { S.muted = !S.muted; render(); }
    });
  }

  function fit() {
    var scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    $('stage').style.transform = 'scale(' + scale + ')';
  }

  function initStatic() {
    $('crestArt').innerHTML = D.crest();
    $('crownCrest').innerHTML = D.crest();
    var med = $('titleMedallions'); med.innerHTML = '';
    [['morrow', 'Captain Morrow'], ['grosk', 'Bailiff Grosk'], ['undertow', 'The Undertow']].forEach(function (m) {
      var div = document.createElement('div');
      div.className = 'medallion';
      div.innerHTML = '<div class="ring">' + D.portrait(D.CAPTAINS[m[0]].portrait) + '</div><div class="cap">' + m[1] + '</div>';
      med.appendChild(div);
    });
  }

  window.addEventListener('resize', fit);
  initStatic();
  bind();
  fit();
  // Idle table behind the title so the title shot has a court to dim.
  S.captain = D.CAPTAINS.morrow;
  S.hand = D.STARTER.slice(0, 5).map(inst);
  S.deck = D.STARTER.slice(5).map(inst);
  S.rivalHand = D.RIVAL_DECKS.morrow.slice(0, 5).map(inst);
  S.rivalPlacements = [inst('driftpod'), inst('razor'), inst('driftpod')];
  S.coach = '<b>Coach:</b> Read the intent, then place your cards.';
  showTitle();

  window.BrineUI = {
    S: S, render: render, inst: inst, startCampaign: startCampaign,
    startDuel: startDuel, showTitle: showTitle, showWin: showWin, showLoss: showLoss,
    hideOverlays: hideOverlays, cardHTML: cardHTML
  };
})();
