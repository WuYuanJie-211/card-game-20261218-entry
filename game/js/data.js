// BRINECROWN data: card pool, decks, captains, relics, SVG art.
// Written fresh for the cover entry. No network, system fonts, inline SVG only.
(function () {
  'use strict';

  var SUITS = {
    FANG: { glyph: '\u25B2', name: 'FANG', beats: 'KELP', color: '#FF7A59' },
    KELP: { glyph: '\u224B', name: 'KELP', beats: 'LURE', color: '#2ED3A3' },
    LURE: { glyph: '\u2726', name: 'LURE', beats: 'FANG', color: '#B78CFF' }
  };
  var LANES = ['SURFACE', 'REEF', 'TRENCH'];

  // id, name, suit, cost, value, effect text (<=8 words), motif key
  var POOL = [
    ['snapjaw', 'Snapjaw', 'FANG', 1, 3, 'Counter: +1 damage', 'jaw'],
    ['piranha', 'Reef Piranha', 'FANG', 1, 2, 'Play 3 cards: +1 POWER', 'fish'],
    ['barbed', 'Barbed Hook', 'FANG', 2, 4, 'Win lane: +1 damage', 'hook'],
    ['razor', 'Razor Maw', 'FANG', 2, 4, 'No effect. Pure bite.', 'maw'],
    ['bloodfin', 'Bloodfin', 'FANG', 2, 3, 'Played: rival here \u22121 POWER', 'fin'],
    ['marrow', 'Marrow Bite', 'FANG', 3, 6, 'Win by 3+: draw 1', 'bone'],
    ['leviathan', "Leviathan's Tooth", 'FANG', 4, 7, 'Win lane: +2 damage', 'tooth'],
    ['driftpod', 'Driftpod', 'KELP', 1, 2, 'Played: +1 Tide', 'pod'],
    ['curtain', 'Kelp Curtain', 'KELP', 1, 2, 'Played: rival here \u22121 POWER', 'curtain'],
    ['nettle', 'Tide Nettle', 'KELP', 2, 4, 'Lose by \u22642: rival takes 1', 'nettle'],
    ['bloom', 'Bloom Warden', 'KELP', 2, 5, 'Your 2nd card: +1 Tide', 'bloom'],
    ['silt', 'Silt Strider', 'KELP', 3, 5, 'Lose lane: still deal 2', 'strider'],
    ['anchor', 'Anchor Kelp', 'KELP', 3, 6, 'No effect. Holds fast.', 'anchor'],
    ['deeproot', 'Deeproot', 'KELP', 4, 7, 'Your SWEEP: +3 damage', 'root'],
    ['dazzle', 'Dazzlefin', 'LURE', 1, 2, 'Played: rival here \u22122 POWER', 'dazzle'],
    ['spark', 'Spark Minnow', 'LURE', 1, 3, 'Played: draw 1', 'minnow'],
    ['glimmer', 'Glimmer Eel', 'LURE', 2, 5, 'Counter: +1 damage', 'eel'],
    ['mirror', 'Mirror Shoal', 'LURE', 2, 4, 'Counter: +3 POWER', 'mirror'],
    ['starlure', 'Starlure', 'LURE', 2, 3, 'Counter win: +2 damage', 'star'],
    ['undertow', 'Undertow Hand', 'LURE', 3, 5, 'Played: +2 Tide', 'hand'],
    ['drowned', 'Drowned Star', 'LURE', 4, 7, 'Played: rival elsewhere \u22121', 'crownstar']
  ];
  var CARDS = {};
  POOL.forEach(function (r) {
    CARDS[r[0]] = { id: r[0], name: r[1], suit: r[2], cost: r[3], value: r[4], fx: r[5], motif: r[6] };
  });

  var STARTER = ['snapjaw', 'snapjaw', 'piranha', 'barbed', 'razor', 'driftpod', 'driftpod', 'nettle', 'nettle', 'curtain', 'glimmer', 'dazzle'];

  // Rival decks, themed per captain (12-14 cards from the pool).
  var RIVAL_DECKS = {
    morrow: ['driftpod', 'curtain', 'nettle', 'bloom', 'anchor', 'silt', 'glimmer', 'mirror', 'spark', 'dazzle', 'razor', 'barbed'],
    morrow2: ['glimmer', 'mirror', 'drowned', 'marrow', 'leviathan', 'barbed', 'starlure', 'dazzle', 'undertow', 'deeproot', 'anchor', 'bloodfin', 'razor'],
    grosk: ['snapjaw', 'barbed', 'barbed', 'razor', 'bloodfin', 'marrow', 'leviathan', 'leviathan', 'glimmer', 'starlure', 'dazzle', 'drowned'],
    grosk2: ['barbed', 'razor', 'bloodfin', 'marrow', 'marrow', 'leviathan', 'leviathan', 'glimmer', 'mirror', 'starlure', 'drowned', 'undertow', 'dazzle'],
    undertow: ['leviathan', 'leviathan', 'marrow', 'barbed', 'bloodfin', 'glimmer', 'mirror', 'starlure', 'drowned', 'undertow', 'dazzle', 'razor', 'deeproot', 'snapjaw']
  };

  var CAPTAINS = {
    morrow: {
      id: 'morrow', name: 'Captain Morrow', title: 'the Angler Queen',
      style: 'OPEN BOOK', styleNote: 'Shows exact card, suit, value, lane.',
      life: 30, portrait: 'angler', maxCards: 3,
      yieldLine: 'Captain Morrow yields the Sunken Stair.'
    },
    grosk: {
      id: 'grosk', name: 'Bailiff Grosk', title: 'the Galleon Crab',
      style: 'TWO-FRONT', styleNote: 'Commits 2 lanes. Suits shown, values ?',
      life: 30, portrait: 'crab', maxCards: 2, handSize: 7,
      yieldLine: 'Bailiff Grosk clatters back to the wreck.'
    },
    undertow: {
      id: 'undertow', name: 'The Undertow', title: 'Admiral of the Drowned Fleet',
      style: 'TIDE OF WAR', styleNote: 'Announces combo. 2 cards, values hidden. SWEEP +6.',
      life: 40, portrait: 'squid', maxCards: 2, sweep: 6, handSize: 7,
      yieldLine: 'The Undertow stills. The court is yours.'
    }
  };

  // Campaign: 8 duels. lifeBonus applies to rival life on remixes.
  var CAMPAIGN = [
    { captain: 'morrow', deck: 'morrow', lifeBonus: 0, place: 'the Sunken Stair' },
    { captain: 'morrow', deck: 'morrow2', lifeBonus: 0, place: 'the Lantern Reef' },
    { captain: 'grosk', deck: 'grosk', lifeBonus: 0, place: 'the Sunken Stair' },
    { captain: 'grosk', deck: 'grosk', lifeBonus: 0, place: 'the Galleon Graveyard' },
    { captain: 'grosk', deck: 'grosk2', lifeBonus: 0, place: 'the Ballast Deep' },
    { captain: 'morrow', deck: 'morrow2', lifeBonus: 6, place: 'the Lantern Reef, remixed' },
    { captain: 'grosk', deck: 'grosk2', lifeBonus: 6, place: 'the Galleon Graveyard, remixed' },
    { captain: 'undertow', deck: 'undertow', lifeBonus: 0, place: 'the Drowned Court' }
  ];

  var RELICS = [
    { id: 'lens', name: 'Tideglass Lens', fx: 'See hidden ? values', icon: 'lens' },
    { id: 'hookrelic', name: 'Barbed Hook', fx: 'FANG +1 POWER in TRENCH', icon: 'hook' },
    { id: 'plate', name: 'Barnacle Plate', fx: 'Prevent first 2 damage each duel', icon: 'plate' },
    { id: 'scale', name: "Siren's Scale", fx: 'LURE counters +1 damage', icon: 'scale' },
    { id: 'charm', name: 'Whalebone Charm', fx: '+4 max LIFE', icon: 'charm' },
    { id: 'compass', name: "Dead Man's Compass", fx: 'Hand refills to 6', icon: 'compass' }
  ];

  var COMBOS = [
    ['PINCER', 'Same suit in 2+ lanes: +1 POWER each'],
    ['SCHOOL', '3 different suits: +1 POWER each'],
    ['TIDE SWEEP', 'Win all 3 lanes: +4 damage'],
    ['LUCKY DIP', 'Win a lane with a 1-cost card: draw 1']
  ];

  // ---------- inline SVG art ----------
  function svg(w, h, inner) {
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="100%" aria-hidden="true">' + inner + '</svg>';
  }
  function motif(key, color) {
    var c = color, b = '#EAF6FF', d = '#0B2148';
    var M = {
      jaw: '<path d="M10 38 Q40 8 70 38 L62 38 L56 26 L50 38 L44 26 L38 38 L32 26 L26 38 L20 26 L16 38 Z" fill="' + c + '"/><path d="M14 44 L66 44 L60 52 L20 52 Z" fill="' + b + '"/>',
      fish: '<ellipse cx="38" cy="32" rx="24" ry="14" fill="' + c + '"/><path d="M60 32 L74 20 L74 44 Z" fill="' + c + '"/><circle cx="28" cy="28" r="3.5" fill="' + d + '"/><path d="M18 38 L26 34 L30 40 L36 34 L40 40" stroke="' + b + '" stroke-width="3" fill="none"/>',
      hook: '<path d="M44 8 L44 34 Q44 50 30 50 Q18 50 18 38" stroke="' + c + '" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M44 20 L56 14 L48 28 Z" fill="' + b + '"/><circle cx="44" cy="8" r="5" fill="' + b + '"/>',
      maw: '<circle cx="40" cy="32" r="24" fill="' + c + '"/><path d="M22 30 L28 40 L34 30 L40 42 L46 30 L52 40 L58 30" stroke="' + b + '" stroke-width="4" fill="none"/><circle cx="30" cy="20" r="3" fill="' + d + '"/><circle cx="50" cy="20" r="3" fill="' + d + '"/>',
      fin: '<path d="M14 46 Q30 14 52 10 Q48 30 66 44 Q40 54 14 46 Z" fill="' + c + '"/><path d="M24 42 Q36 24 48 18" stroke="' + b + '" stroke-width="3" fill="none"/>',
      bone: '<rect x="34" y="18" width="12" height="28" rx="5" fill="' + b + '"/><circle cx="34" cy="16" r="8" fill="' + b + '"/><circle cx="46" cy="16" r="8" fill="' + b + '"/><circle cx="34" cy="48" r="8" fill="' + b + '"/><circle cx="46" cy="48" r="8" fill="' + b + '"/><path d="M28 32 L52 32" stroke="' + c + '" stroke-width="4"/>',
      tooth: '<path d="M26 10 L54 10 L48 34 L40 54 L32 34 Z" fill="' + b + '"/><path d="M26 10 L54 10 L52 20 L28 20 Z" fill="' + c + '"/>',
      pod: '<ellipse cx="40" cy="34" rx="18" ry="20" fill="' + c + '"/><path d="M40 14 Q36 6 30 6 M40 14 Q46 6 52 8" stroke="' + c + '" stroke-width="4" fill="none"/><circle cx="34" cy="30" r="3" fill="' + d + '"/><circle cx="46" cy="30" r="3" fill="' + d + '"/><path d="M32 42 Q40 46 48 42" stroke="' + d + '" stroke-width="3" fill="none"/>',
      curtain: '<path d="M20 8 Q16 30 22 54 M34 8 Q30 30 36 54 M48 8 Q44 30 50 54 M62 8 Q58 30 64 54" stroke="' + c + '" stroke-width="6" fill="none" stroke-linecap="round"/>',
      nettle: '<path d="M18 26 Q40 8 62 26 Q62 36 40 36 Q18 36 18 26 Z" fill="' + c + '"/><path d="M26 36 Q22 48 28 56 M40 36 Q38 50 44 56 M54 36 Q50 48 56 54" stroke="' + c + '" stroke-width="4" fill="none"/><circle cx="32" cy="24" r="2.5" fill="' + b + '"/><circle cx="48" cy="24" r="2.5" fill="' + b + '"/>',
      bloom: '<circle cx="40" cy="32" r="9" fill="#F5B93F"/><path d="M40 10 Q48 22 40 24 Q32 22 40 10 M62 24 Q52 30 50 24 Q54 16 62 24 M62 42 Q52 38 52 44 Q58 50 62 42 M40 54 Q32 42 40 40 Q48 42 40 54 M18 42 Q28 38 28 44 Q22 50 18 42 M18 24 Q28 30 30 24 Q26 16 18 24" fill="' + c + '"/>',
      strider: '<ellipse cx="40" cy="28" rx="14" ry="10" fill="' + c + '"/><path d="M30 36 L18 54 M40 38 L38 56 M50 36 L62 54 M28 24 L14 14 M52 24 L66 14" stroke="' + c + '" stroke-width="4" stroke-linecap="round"/><circle cx="35" cy="26" r="2.5" fill="' + d + '"/><circle cx="45" cy="26" r="2.5" fill="' + d + '"/>',
      anchor: '<circle cx="40" cy="12" r="6" fill="none" stroke="' + b + '" stroke-width="4"/><path d="M40 18 L40 48 M24 28 L56 28 M18 40 Q20 56 40 56 Q60 56 62 40" stroke="' + b + '" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M24 28 Q30 40 26 48 M56 28 Q50 40 54 48" stroke="' + c + '" stroke-width="4" fill="none"/>',
      root: '<path d="M40 6 L40 30 M40 30 Q24 36 18 54 M40 30 Q40 44 34 56 M40 30 Q56 36 62 54 M40 18 Q28 14 22 6 M40 18 Q52 14 58 6" stroke="' + c + '" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="40" cy="30" r="6" fill="#F5B93F"/>',
      dazzle: '<path d="M40 8 L46 26 L64 26 L50 37 L55 54 L40 43 L25 54 L30 37 L16 26 L34 26 Z" fill="' + c + '"/><circle cx="40" cy="32" r="5" fill="' + b + '"/>',
      minnow: '<ellipse cx="36" cy="32" rx="20" ry="10" fill="' + c + '"/><path d="M54 32 L68 22 L68 42 Z" fill="' + c + '"/><circle cx="27" cy="29" r="3" fill="' + d + '"/><path d="M62 12 L58 20 L66 20 L60 28" stroke="#F5B93F" stroke-width="3" fill="none"/>',
      eel: '<path d="M12 40 Q28 18 44 34 Q58 46 68 28" stroke="' + c + '" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="66" cy="26" r="4" fill="' + b + '"/><path d="M24 30 Q30 22 38 26" stroke="#F5B93F" stroke-width="3" fill="none"/>',
      mirror: '<ellipse cx="30" cy="32" rx="14" ry="18" fill="' + c + '"/><ellipse cx="52" cy="32" rx="14" ry="18" fill="' + b + '" opacity="0.85"/><circle cx="26" cy="26" r="3" fill="' + d + '"/><circle cx="56" cy="26" r="3" fill="' + d + '"/>',
      star: '<path d="M40 6 L47 24 L66 24 L51 36 L56 54 L40 42 L24 54 L29 36 L14 24 L33 24 Z" fill="#F5B93F"/><circle cx="40" cy="31" r="6" fill="' + c + '"/>',
      hand: '<path d="M16 48 Q24 30 34 36 L34 20 Q34 14 40 16 L42 30 L46 16 Q52 14 52 22 L52 34 Q62 30 64 40 Q64 52 48 54 L28 54 Q16 54 16 48 Z" fill="' + c + '"/><path d="M12 56 Q24 50 36 56 Q48 62 60 56" stroke="#39E6D6" stroke-width="3" fill="none"/>',
      crownstar: '<path d="M40 18 L46 32 L60 32 L49 41 L53 54 L40 45 L27 54 L31 41 L20 32 L34 32 Z" fill="#F5B93F"/><path d="M28 18 L34 8 L40 16 L46 8 L52 18 Z" fill="' + c + '"/>',
      lens: '<circle cx="36" cy="30" r="18" fill="none" stroke="' + c + '" stroke-width="6"/><path d="M50 44 L64 56" stroke="' + c + '" stroke-width="7" stroke-linecap="round"/><circle cx="36" cy="30" r="6" fill="#F5B93F"/>',
      plate: '<path d="M18 20 Q40 10 62 20 L60 42 Q40 56 20 42 Z" fill="' + c + '"/><circle cx="30" cy="28" r="5" fill="' + b + '"/><circle cx="46" cy="24" r="4" fill="' + b + '"/><circle cx="40" cy="38" r="6" fill="' + b + '"/>',
      scale: '<path d="M40 8 Q62 28 54 48 Q40 58 26 48 Q18 28 40 8 Z" fill="' + c + '"/><path d="M40 16 Q52 30 47 44 M40 16 Q28 30 33 44" stroke="' + b + '" stroke-width="3" fill="none"/>',
      charm: '<path d="M24 14 Q40 8 56 14 L50 34 Q40 54 30 34 Z" fill="' + b + '"/><path d="M28 20 Q40 26 52 20" stroke="' + c + '" stroke-width="4" fill="none"/>',
      compass: '<circle cx="40" cy="32" r="22" fill="none" stroke="' + c + '" stroke-width="5"/><path d="M40 16 L46 32 L40 48 L34 32 Z" fill="#F5B93F"/><circle cx="40" cy="32" r="4" fill="' + b + '"/>'
    };
    return svg(80, 64, M[key] || M.star);
  }

  function portrait(key) {
    var P = {
      angler: '<circle cx="50" cy="54" r="42" fill="#12315E"/><path d="M50 22 Q54 8 68 8" stroke="#F5B93F" stroke-width="4" fill="none"/><circle cx="70" cy="9" r="7" fill="#F5B93F"/><ellipse cx="48" cy="56" rx="30" ry="24" fill="#FF5A7A"/><path d="M24 62 L32 52 L38 62 L44 52 L50 62 L56 52 L62 62 L68 52 L72 62" stroke="#EAF6FF" stroke-width="4" fill="none"/><circle cx="38" cy="46" r="4" fill="#061224"/><circle cx="60" cy="46" r="4" fill="#061224"/><path d="M34 26 L42 16 L50 24 L58 16 L66 26 Z" fill="#F5B93F"/>',
      crab: '<circle cx="50" cy="54" r="42" fill="#12315E"/><ellipse cx="50" cy="58" rx="30" ry="20" fill="#FF5A7A"/><circle cx="28" cy="34" r="11" fill="#FF5A7A"/><circle cx="72" cy="34" r="11" fill="#FF5A7A"/><path d="M28 34 L20 26 M72 34 L80 26" stroke="#EAF6FF" stroke-width="4"/><path d="M20 70 L10 80 M80 70 L90 80 M30 76 L24 88 M70 76 L76 88" stroke="#FF5A7A" stroke-width="5" stroke-linecap="round"/><path d="M64 18 L64 38 Q64 48 56 48" stroke="#F5B93F" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="42" cy="52" r="4" fill="#061224"/><circle cx="58" cy="52" r="4" fill="#061224"/>',
      squid: '<circle cx="50" cy="54" r="42" fill="#12315E"/><path d="M26 44 Q50 16 74 44 L74 56 Q50 46 26 56 Z" fill="#B78CFF"/><path d="M30 56 Q26 74 34 84 M42 58 Q40 76 46 86 M58 58 Q60 76 54 86 M70 56 Q74 74 66 84" stroke="#B78CFF" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="36" cy="44" r="3" fill="#F5B93F"/><circle cx="50" cy="40" r="3.5" fill="#F5B93F"/><circle cx="64" cy="44" r="3" fill="#F5B93F"/><circle cx="42" cy="50" r="2.5" fill="#F5B93F"/><circle cx="58" cy="50" r="2.5" fill="#F5B93F"/><circle cx="30" cy="52" r="2" fill="#F5B93F"/><circle cx="70" cy="52" r="2" fill="#F5B93F"/><circle cx="50" cy="50" r="2.5" fill="#F5B93F"/><circle cx="50" cy="34" r="2" fill="#F5B93F"/><path d="M24 30 Q50 20 76 30 L70 22 Q50 14 30 22 Z" fill="#061224" stroke="#F5B93F" stroke-width="2"/>'
    };
    return svg(100, 100, P[key] || P.angler);
  }

  function crest() {
    return svg(160, 90,
      '<path d="M30 78 Q24 40 38 16 M52 80 Q50 38 60 12 M80 82 L80 10 M108 80 Q110 38 100 12 M130 78 Q136 40 122 16" stroke="#2ED3A3" stroke-width="7" fill="none" stroke-linecap="round"/>' +
      '<path d="M44 34 L58 14 L80 30 L102 14 L116 34 L108 50 L52 50 Z" fill="#F5B93F"/>' +
      '<circle cx="80" cy="62" r="10" fill="#39E6D6"/><path d="M20 82 Q50 72 80 82 Q110 92 140 82" stroke="#39E6D6" stroke-width="4" fill="none"/>');
  }

  function wheelSVG(activeFrom, activeTo) {
    // Triangle of 3 suit nodes; active arc glows gold.
    var nodes = {
      FANG: [70, 22], KELP: [24, 86], LURE: [116, 86]
    };
    function arc(a, b, on) {
      var A = nodes[a], B = nodes[b];
      var mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
      var cx = 70, cy = 62;
      var qx = mx + (mx - cx) * 0.35, qy = my + (my - cy) * 0.35;
      return '<path d="M' + A[0] + ' ' + A[1] + ' Q' + qx + ' ' + qy + ' ' + B[0] + ' ' + B[1] + '" stroke="' + (on ? '#F5B93F' : '#2A4A7A') + '" stroke-width="' + (on ? 5 : 3) + '" fill="none" stroke-linecap="round"/>' +
        (on ? '<circle cx="' + B[0] + '" cy="' + B[1] + '" r="5" fill="#F5B93F"/>' : '');
    }
    var s = arc('FANG', 'KELP', activeFrom === 'FANG' && activeTo === 'KELP') +
      arc('KELP', 'LURE', activeFrom === 'KELP' && activeTo === 'LURE') +
      arc('LURE', 'FANG', activeFrom === 'LURE' && activeTo === 'FANG');
    ['FANG', 'KELP', 'LURE'].forEach(function (k) {
      var n = nodes[k], S = SUITS[k];
      var hot = (k === activeFrom || k === activeTo);
      s += '<circle cx="' + n[0] + '" cy="' + n[1] + '" r="17" fill="#0B2148" stroke="' + (hot ? '#F5B93F' : S.color) + '" stroke-width="' + (hot ? 4 : 2.5) + '"/>' +
        '<text x="' + n[0] + '" y="' + (n[1] + 6) + '" text-anchor="middle" font-size="16" fill="' + S.color + '" font-weight="bold">' + S.glyph + '</text>' +
        '<text x="' + n[0] + '" y="' + (n[1] + 30) + '" text-anchor="middle" font-size="9" fill="#BFE3FF" font-weight="bold">' + k + '</text>';
    });
    return svg(140, 124, s);
  }

  window.BrineData = {
    SUITS: SUITS, LANES: LANES, CARDS: CARDS, STARTER: STARTER,
    RIVAL_DECKS: RIVAL_DECKS, CAPTAINS: CAPTAINS, CAMPAIGN: CAMPAIGN,
    RELICS: RELICS, COMBOS: COMBOS, motif: motif, portrait: portrait,
    crest: crest, wheelSVG: wheelSVG
  };
})();
