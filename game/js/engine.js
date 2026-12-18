// BRINECROWN engine: pure duel logic (power, combos, effects, AI, hint).
// No DOM. Runs in the browser and under Node for the AI-vs-AI simulation.
(function (global) {
  'use strict';

  var BEATS = { FANG: 'KELP', KELP: 'LURE', LURE: 'FANG' };

  function counters(a, b) { return !!a && !!b && BEATS[a.suit] === b.suit; }

  function shuffled(ids, rng) {
    var a = ids.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // Combo bonuses for one side's placed cards (array of 3, nulls allowed).
  function comboBonuses(cards) {
    var placed = cards.filter(Boolean);
    var bonus = [0, 0, 0];
    var tags = [];
    if (placed.length >= 2) {
      var counts = {};
      placed.forEach(function (c) { counts[c.suit] = (counts[c.suit] || 0) + 1; });
      var pincer = false;
      cards.forEach(function (c, i) {
        if (c && counts[c.suit] >= 2) { bonus[i] += 1; pincer = true; }
      });
      if (pincer) tags.push('PINCER');
    }
    if (placed.length === 3) {
      var suits = {};
      placed.forEach(function (c) { suits[c.suit] = true; });
      if (Object.keys(suits).length === 3) {
        bonus = bonus.map(function (b, i) { return cards[i] ? b + 1 : b; });
        tags.push('SCHOOL');
      }
    }
    return { bonus: bonus, tags: tags };
  }

  // Debuffs each side suffers from the other's "played" effects.
  function debuffs(mine, theirs) {
    var d = [0, 0, 0];
    theirs.forEach(function (c, i) {
      if (!c) return;
      if (c.id === 'bloodfin' || c.id === 'curtain') d[i] += 1;
      if (c.id === 'dazzle') d[i] += 2;
      if (c.id === 'drowned') {
        for (var k = 0; k < 3; k++) if (k !== i) d[k] += 1;
      }
    });
    return d;
  }

  // Effective POWER per lane for both sides.
  // opts: { relics: {hookrelic:true...} for the player side }
  function powers(you, rival, opts) {
    opts = opts || {};
    var cy = comboBonuses(you), cr = comboBonuses(rival);
    var dy = debuffs(you, rival), dr = debuffs(rival, you);
    var yCount = you.filter(Boolean).length, rCount = rival.filter(Boolean).length;
    function calc(cards, foes, combo, deb, count, isPlayer) {
      return cards.map(function (c, i) {
        if (!c) return null;
        var p = c.value + combo.bonus[i];
        var foe = foes[i];
        var ctr = counters(c, foe);
        if (ctr) p += (c.id === 'mirror' ? 3 : 2);
        if (c.id === 'piranha' && count === 3) p += 1;
        if (isPlayer && opts.relics && opts.relics.hookrelic && c.suit === 'FANG' && i === 2) p += 1;
        p -= deb[i];
        if (p < 0) p = 0;
        return { power: p, counter: ctr, combo: combo.bonus[i], debuff: deb[i] };
      });
    }
    return {
      you: calc(you, rival, cy, dy, yCount, true),
      rival: calc(rival, you, cr, dr, rCount, false),
      youTags: cy.tags, rivalTags: cr.tags
    };
  }

  function winBonus(card, foe, relics, isPlayer) {
    var b = 0;
    if (!card) return 0;
    if (card.id === 'barbed') b += 1;
    if (card.id === 'leviathan') b += 2;
    if ((card.id === 'snapjaw' || card.id === 'glimmer') && counters(card, foe)) b += 1;
    if (card.id === 'starlure' && counters(card, foe)) b += 2;
    if (isPlayer && relics && relics.scale && card.suit === 'LURE' && counters(card, foe)) b += 1;
    return b;
  }

  // Resolve one round. Returns per-lane results + total damage each way.
  // opts: { relics, rivalSweep (boss 6), playerSweepBase }
  function resolveRound(you, rival, opts) {
    opts = opts || {};
    var pw = powers(you, rival, opts);
    var lanes = [];
    var dmgToRival = 0, dmgToYou = 0;
    var youWins = 0, rivalWins = 0;
    var drawsYou = 0, drawsRival = 0;
    for (var i = 0; i < 3; i++) {
      var y = you[i], r = rival[i];
      var yp = pw.you[i] ? pw.you[i].power : null;
      var rp = pw.rival[i] ? pw.rival[i].power : null;
      var res = { lane: i, youPower: yp, rivalPower: rp, winner: null, dmgToRival: 0, dmgToYou: 0, counterYou: !!(pw.you[i] && pw.you[i].counter), counterRival: !!(pw.rival[i] && pw.rival[i].counter) };
      if (y && r) {
        if (yp > rp) {
          res.winner = 'you';
          res.dmgToRival = (yp - rp) + winBonus(y, r, opts.relics, true);
          youWins++;
          if (y.cost === 1) drawsYou += 1; // LUCKY DIP
          if (y.id === 'marrow' && (yp - rp) >= 3) drawsYou += 1;
          if (r.id === 'nettle' && (yp - rp) <= 2) res.dmgToYou += 1;
          if (r.id === 'silt') res.dmgToYou += 2;
        } else if (rp > yp) {
          res.winner = 'rival';
          res.dmgToYou = (rp - yp) + winBonus(r, y, null, false);
          rivalWins++;
          if (r.cost === 1) drawsRival += 1;
          if (r.id === 'marrow' && (rp - yp) >= 3) drawsRival += 1;
          if (y.id === 'nettle' && (rp - yp) <= 2) res.dmgToRival += 1;
          if (y.id === 'silt') res.dmgToRival += 2;
        } else {
          res.winner = 'tie';
        }
      } else if (y && !r) {
        res.winner = 'you';
        res.dmgToRival = yp + winBonus(y, null, opts.relics, true);
        youWins++;
        if (y.cost === 1) drawsYou += 1;
        if (y.id === 'marrow') drawsYou += 1;
      } else if (r && !y) {
        res.winner = 'rival';
        res.dmgToYou = rp + winBonus(r, null, null, false);
        rivalWins++;
        if (r.cost === 1) drawsRival += 1;
        if (r.id === 'marrow') drawsRival += 1;
      }
      dmgToRival += res.dmgToRival;
      dmgToYou += res.dmgToYou;
      lanes.push(res);
    }
    var sweepYou = youWins === 3, sweepRival = rivalWins === 3;
    var sweepDmgYou = 0, sweepDmgRival = 0;
    if (sweepYou) {
      sweepDmgYou = 4 + (you.some(function (c) { return c && c.id === 'deeproot'; }) ? 3 : 0);
      dmgToRival += sweepDmgYou;
    }
    if (sweepRival) {
      sweepDmgRival = (opts.rivalSweep || 4) + (rival.some(function (c) { return c && c.id === 'deeproot'; }) ? 3 : 0);
      dmgToYou += sweepDmgRival;
    }
    return {
      lanes: lanes, dmgToRival: dmgToRival, dmgToYou: dmgToYou,
      youWins: youWins, rivalWins: rivalWins,
      sweepYou: sweepYou, sweepRival: sweepRival,
      sweepDmgYou: sweepDmgYou, sweepDmgRival: sweepDmgRival,
      drawsYou: drawsYou, drawsRival: drawsRival,
      powers: pw
    };
  }

  // All legal placements of hand cards into lanes within a Tide budget.
  // Returns list of [cardIdx|null, cardIdx|null, cardIdx|null] (lane -> hand index).
  function legalPlacements(hand, tide) {
    var out = [];
    var n = hand.length;
    function rec(lane, used, cost, cur) {
      if (lane === 3) { out.push(cur.slice()); return; }
      cur.push(null); rec(lane + 1, used, cost, cur); cur.pop();
      for (var i = 0; i < n; i++) {
        if (used[i]) continue;
        var c = hand[i];
        if (cost + c.cost > tide + tideBonusOf(cur, hand)) continue;
        used[i] = true; cur.push(i);
        rec(lane + 1, used, cost + c.cost, cur);
        cur.pop(); used[i] = false;
      }
    }
    function tideBonusOf(cur, hand) {
      var b = 0, placed = 0;
      cur.forEach(function (idx) {
        if (idx === null || idx === undefined) return;
        placed++;
        var c = hand[idx];
        if (c.id === 'driftpod') b += 1;
        if (c.id === 'undertow') b += 2;
        if (c.id === 'bloom' && placed === 2) b += 1;
      });
      return b;
    }
    rec(0, {}, 0, []);
    return out;
  }

  function placementCards(hand, placement) {
    return placement.map(function (idx) { return idx === null ? null : hand[idx]; });
  }

  // Predicted differential of a placement vs known rival cards (intent).
  // Unknown rival values (null card with suit known) use expected value 4.
  function predict(youCards, rivalKnown, opts) {
    var rival = rivalKnown.map(function (k) {
      if (!k) return null;
      if (k.card) return k.card;
      return { id: '__unknown', suit: k.suit, cost: 2, value: 4 };
    });
    var r = resolveRound(youCards, rival, opts);
    return r.dmgToRival - r.dmgToYou;
  }

  // Hint: search every legal placement, recommend the best differential.
  function bestPlacement(hand, rivalKnown, tide, opts) {
    var placements = legalPlacements(hand, tide);
    var best = null, bestScore = -Infinity;
    placements.forEach(function (p) {
      var cards = placementCards(hand, p);
      var placed = cards.filter(Boolean).length;
      if (placed === 0) return;
      var score = predict(cards, rivalKnown, opts);
      // Small tie-breaks: prefer more cards, then cheaper total cost.
      var cost = cards.reduce(function (s, c) { return s + (c ? c.cost : 0); }, 0);
      score += placed * 0.01 - cost * 0.001;
      if (score > bestScore) { bestScore = score; best = p; }
    });
    return { placement: best, score: bestScore };
  }

  // Rival AI: pick placements from its hand. Honest: never sees your hand.
  // Stage 1 scores by own effective power + combos + countering your
  // last-round suits. Stage 2 (when an opponent model is supplied) keeps the
  // top candidates and picks the one your best response hurts least, sampled
  // from hypothetical hands drawn from your public deck composition.
  function aiPlacements(hand, maxCards, tide, lastSuits, rng, oppModel) {
    var placements = legalPlacements(hand, tide);
    var suitFreq = {};
    (lastSuits || []).forEach(function (s) { suitFreq[s] = (suitFreq[s] || 0) + 1; });
    var scored = [];
    placements.forEach(function (p) {
      var cards = placementCards(hand, p);
      var placed = cards.filter(Boolean);
      if (placed.length === 0 || placed.length > maxCards) return;
      var combo = comboBonuses(cards);
      var score = 0;
      cards.forEach(function (c, i) {
        if (!c) return;
        score += c.value + combo.bonus[i];
        if (c.id === 'piranha' && placed.length === 3) score += 1;
        // Counter the suit you favoured last round.
        Object.keys(suitFreq).forEach(function (s) {
          if (BEATS[c.suit] === s) score += suitFreq[s] * 0.8;
        });
        if (i === 2) score += 0.3; // slight Trench preference
        score += rng() * 0.4;
      });
      if (combo.tags.length) score += 1.2;
      scored.push({ p: p, cards: cards, score: score });
    });
    if (!scored.length) return [null, null, null];
    scored.sort(function (a, b) { return b.score - a.score; });
    if (!oppModel || !oppModel.sampleHand) return scored[0].p;
    var top = scored.slice(0, 16);
    var best = top[0].p, bestScore = -Infinity;
    top.forEach(function (cand) {
      var known = cand.cards.map(function (c) {
        if (!c) return null;
        return oppModel.exact ? { card: c, suit: c.suit } : { suit: c.suit };
      });
      var trueKnown = cand.cards.map(function (c) { return c ? { card: c, suit: c.suit } : null; });
      var total = 0, n = 8;
      for (var s = 0; s < n; s++) {
        var sample = oppModel.sampleHand();
        // The player responds to what it can see (suits, or exact cards vs
        // Morrow); the rival scores the response against its true cards, so
        // strong hidden values bluff correctly.
        var resp = bestPlacement(sample, known, tide, { relics: {}, rivalSweep: oppModel.rivalSweep || 4 });
        if (!resp.placement) continue;
        var respCards = placementCards(sample, resp.placement);
        total += predict(respCards, trueKnown, { relics: {}, rivalSweep: oppModel.rivalSweep || 4 });
      }
      // Lower predicted player differential is better for the rival;
      // own-power score breaks ties.
      var score = -(total / n) + cand.score * 0.05;
      if (score > bestScore) { bestScore = score; best = cand.p; }
    });
    return best;
  }

  // Combo the Undertow announces: PINCER if its placement pincers, else SCHOOL
  // if it schools, else the combo it is closest to (announced intent).
  function announcedCombo(cards) {
    var t = comboBonuses(cards).tags;
    if (t.indexOf('PINCER') >= 0) return 'PINCER';
    if (t.indexOf('SCHOOL') >= 0) return 'SCHOOL';
    return 'PINCER';
  }

  var api = {
    BEATS: BEATS, counters: counters, shuffled: shuffled,
    comboBonuses: comboBonuses, powers: powers, resolveRound: resolveRound,
    legalPlacements: legalPlacements, placementCards: placementCards,
    predict: predict, bestPlacement: bestPlacement,
    aiPlacements: aiPlacements, announcedCombo: announcedCombo
  };
  global.BrineEngine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
