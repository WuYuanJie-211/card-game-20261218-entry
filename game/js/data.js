// BRINECROWN v2 data: the 24-card pool across three suits, the three captain
// signatures, the six relics of the Descent, and every inline SVG illustration
// (card creatures, captain portraits, crown art). Pure data + art builders.

const SUITS = {
  FANG: { shape: '▲', colour: '#ff5a7a', dark: '#7a1f33', beats: 'KELP' },
  KELP: { shape: '≋', colour: '#2fe6a8', dark: '#0d5c40', beats: 'LURE' },
  LURE: { shape: '✦', colour: '#b78bff', dark: '#4a2a7a', beats: 'FANG' },
};
const SUIT_ORDER = ['FANG', 'KELP', 'LURE'];
const LANES = ['SURFACE', 'REEF', 'TRENCH'];

// effect kinds: counterDmg, winDmg, counterPow, drawWin, drawPlayed, tidePlayed,
// healWin, healLose, loseDmg, debuff, holdTie, trenchPow, pincerPow, none
const CARD_POOL = [
  // ---- FANG ▲ : bite first ----
  { id: 'snapjaw', name: 'Snapjaw', suit: 'FANG', cost: 1, power: 3, art: 'snapjaw', effect: 'counterDmg', amount: 1, text: 'Counter: +1 dmg' },
  { id: 'barbed-hook', name: 'Barbed Hook', suit: 'FANG', cost: 2, power: 4, art: 'hook', effect: 'winDmg', amount: 1, text: 'Win lane: +1 dmg' },
  { id: 'razor-maw', name: 'Razor Maw', suit: 'FANG', cost: 2, power: 4, art: 'razormaw', effect: 'none', amount: 0, text: 'No effect. Pure bite.' },
  { id: 'pincer-crab', name: 'Pincer Crab', suit: 'FANG', cost: 2, power: 3, art: 'crab', effect: 'pincerPow', amount: 2, text: 'Pincer: +2 POWER' },
  { id: 'leviathan-tooth', name: 'Leviathan Tooth', suit: 'FANG', cost: 3, power: 7, art: 'tooth', effect: 'none', amount: 0, text: 'No effect. Pure bite.' },
  { id: 'needlefish', name: 'Needlefish', suit: 'FANG', cost: 1, power: 2, art: 'needlefish', effect: 'drawWin', amount: 1, text: 'Win lane: draw 1' },
  { id: 'bloodfin', name: 'Bloodfin', suit: 'FANG', cost: 2, power: 4, art: 'bloodfin', effect: 'loseDmg', amount: 2, text: 'Lose lane: deal 2' },
  { id: 'mawmother', name: 'Mawmother', suit: 'FANG', cost: 3, power: 6, art: 'mawmother', effect: 'counterDmg', amount: 2, text: 'Counter: +2 dmg' },
  // ---- KELP ≋ : hold the reef ----
  { id: 'driftpod', name: 'Driftpod', suit: 'KELP', cost: 1, power: 2, art: 'driftpod', effect: 'tidePlayed', amount: 1, text: 'Played: +1 Tide' },
  { id: 'anchor-kelp', name: 'Anchor Kelp', suit: 'KELP', cost: 3, power: 6, art: 'anchorkelp', effect: 'holdTie', amount: 0, text: 'Holds: wins ties' },
  { id: 'kelp-sprite', name: 'Kelp Sprite', suit: 'KELP', cost: 1, power: 3, art: 'sprite', effect: 'healWin', amount: 2, text: 'Win lane: heal 2' },
  { id: 'reefback-turtle', name: 'Reefback Turtle', suit: 'KELP', cost: 2, power: 4, art: 'turtle', effect: 'healLose', amount: 2, text: 'Lose lane: heal 2' },
  { id: 'barnacle-ram', name: 'Barnacle Ram', suit: 'KELP', cost: 3, power: 5, art: 'ram', effect: 'trenchPow', amount: 2, text: '+2 POWER in TRENCH' },
  { id: 'sargasso-veil', name: 'Sargasso Veil', suit: 'KELP', cost: 2, power: 3, art: 'veil', effect: 'counterPow', amount: 2, text: 'Counter: +2 POWER' },
  { id: 'mother-reef', name: 'Mother Reef', suit: 'KELP', cost: 3, power: 5, art: 'motherreef', effect: 'drawWin', amount: 1, text: 'Win lane: draw 1' },
  { id: 'tidepool-clam', name: 'Tidepool Clam', suit: 'KELP', cost: 1, power: 2, art: 'clam', effect: 'drawPlayed', amount: 1, text: 'Played: draw 1' },
  // ---- LURE ✦ : light that bites ----
  { id: 'glimmer-eel', name: 'Glimmer Eel', suit: 'LURE', cost: 2, power: 5, art: 'eel', effect: 'counterDmg', amount: 1, text: 'Counter: +1 dmg' },
  { id: 'mirror-shoal', name: 'Mirror Shoal', suit: 'LURE', cost: 2, power: 4, art: 'shoal', effect: 'counterPow', amount: 3, text: 'Counter: +3 POWER' },
  { id: 'lantern-jelly', name: 'Lantern Jelly', suit: 'LURE', cost: 1, power: 3, art: 'jelly', effect: 'tidePlayed', amount: 1, text: 'Played: +1 Tide' },
  { id: 'angler-queen', name: 'Angler Queen', suit: 'LURE', cost: 3, power: 6, art: 'angler', effect: 'counterDmg', amount: 2, text: 'Counter: +2 dmg' },
  { id: 'seahorse-herald', name: 'Seahorse Herald', suit: 'LURE', cost: 1, power: 2, art: 'seahorse', effect: 'drawPlayed', amount: 1, text: 'Played: draw 1' },
  { id: 'ink-squid', name: 'Ink Squid', suit: 'LURE', cost: 2, power: 4, art: 'squid', effect: 'debuff', amount: 2, text: 'Rival here: −2 POWER' },
  { id: 'ray-of-dusk', name: 'Ray of Dusk', suit: 'LURE', cost: 3, power: 5, art: 'ray', effect: 'healWin', amount: 2, text: 'Win lane: heal 2' },
  { id: 'drowned-star', name: 'Drowned Star', suit: 'LURE', cost: 3, power: 7, art: 'star', effect: 'none', amount: 0, text: 'No effect. Pure glow.' },
];
const CARD_BY_ID = {};
for (const card of CARD_POOL) CARD_BY_ID[card.id] = card;

const PLAYER_STARTER_DECK = [
  'snapjaw', 'snapjaw', 'barbed-hook', 'razor-maw', 'needlefish', 'pincer-crab',
  'driftpod', 'driftpod', 'kelp-sprite', 'anchor-kelp', 'reefback-turtle', 'tidepool-clam',
  'glimmer-eel', 'mirror-shoal', 'lantern-jelly', 'seahorse-herald', 'ink-squid', 'ray-of-dusk',
];

const CAPTAINS = {
  morrow: {
    id: 'morrow', name: 'Captain Morrow', title: 'the Angler Queen', signature: 'OPEN BOOK',
    signatureText: 'Her cards stage face-up — read and counter her.',
    life: 30, faceUp: true, portrait: 'morrow',
    intent: 'Morrow shows every card. Counter her FANG in the Reef.',
    deck: ['glimmer-eel', 'mirror-shoal', 'angler-queen', 'lantern-jelly', 'seahorse-herald', 'ink-squid',
      'razor-maw', 'snapjaw', 'needlefish', 'bloodfin', 'driftpod', 'kelp-sprite', 'reefback-turtle',
      'tidepool-clam', 'sargasso-veil', 'ray-of-dusk', 'drowned-star', 'barbed-hook'],
  },
  grosk: {
    id: 'grosk', name: 'Bailiff Grosk', title: 'the Reef Bailiff', signature: 'TWO-FRONT',
    signatureText: 'From round 3 he stages 2 cards in one lane.',
    life: 34, faceUp: false, portrait: 'grosk',
    intent: 'Grosk hides his cards. From round 3, one lane hits twice.',
    deck: ['razor-maw', 'snapjaw', 'pincer-crab', 'barbed-hook', 'bloodfin', 'leviathan-tooth',
      'mawmother', 'needlefish', 'driftpod', 'anchor-kelp', 'barnacle-ram', 'kelp-sprite',
      'reefback-turtle', 'mother-reef', 'glimmer-eel', 'ink-squid', 'lantern-jelly', 'seahorse-herald'],
  },
  undertow: {
    id: 'undertow', name: 'The Undertow', title: 'the Drowned Voice', signature: 'TIDE OF WAR',
    signatureText: 'Gains +1 Tide every other round. 40 LIFE.',
    life: 40, faceUp: false, portrait: 'undertow',
    intent: 'The Undertow floods every other round. End it fast.',
    deck: ['angler-queen', 'drowned-star', 'glimmer-eel', 'mirror-shoal', 'ray-of-dusk', 'ink-squid',
      'anchor-kelp', 'mother-reef', 'barnacle-ram', 'sargasso-veil', 'kelp-sprite', 'driftpod',
      'mawmother', 'leviathan-tooth', 'bloodfin', 'razor-maw', 'lantern-jelly', 'tidepool-clam'],
  },
};

// The Descent: 8 duels, captains rotate, LIFE scales 30 / 34 / 40 by captain.
const CAMPAIGN_ORDER = ['morrow', 'grosk', 'morrow', 'undertow', 'grosk', 'morrow', 'undertow', 'undertow'];

const RELICS = [
  { id: 'tideglass-lens', name: 'Tideglass Lens', icon: '◉', text: '+1 Tide every round' },
  { id: 'barnacle-plate', name: 'Barnacle Plate', icon: '⬢', text: '+8 max LIFE, heal 8' },
  { id: 'sirens-scale', name: "Siren's Scale", icon: '✦', text: 'Counter hits deal +1 dmg' },
  { id: 'current-bell', name: 'Current Bell', icon: '≋', text: 'Lane currents give +2' },
  { id: 'deep-net', name: 'Deep Net', icon: '▦', text: 'Draw up to 6 cards' },
  { id: 'second-wind', name: 'Second Wind', icon: '✚', text: 'Heal 2 when you win a lane' },
];
const RELIC_BY_ID = {};
for (const relic of RELICS) RELIC_BY_ID[relic.id] = relic;

const COMBO_DEFS = [
  { id: 'school', name: 'SCHOOL', text: '3 suits in play · +1 each' },
  { id: 'pincer', name: 'PINCER', text: 'same suit 2+ lanes · +1' },
  { id: 'sweep', name: 'TIDE SWEEP', text: 'win all 3 lanes · +4 dmg' },
  { id: 'luckydip', name: 'LUCKY DIP', text: 'win with 1-cost · draw 1' },
];

// ---------- creature art: one bold SVG per card, drawn to read at thumbnail size ----------
function creatureArtSvg(artKey, suitColour) {
  const c = suitColour;
  const art = {
    snapjaw: `<path d="M12 52 Q50 18 88 52 Q50 66 12 52Z" fill="${c}"/><path d="M20 52 l6-12 6 12 6-13 6 13 6-13 6 13 6-12 6 12 6-11 4 9" fill="#fff"/><circle cx="74" cy="38" r="4" fill="#061224"/>`,
    hook: `<path d="M62 8 v34 q0 22-20 22 q-16 0-16-14" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round"/><path d="M26 50 l-9-12 16 2Z" fill="#f5b93f"/><circle cx="62" cy="8" r="6" fill="#f5b93f"/>`,
    razormaw: `<path d="M6 44 Q40 16 78 34 L94 22 L86 44 L94 64 L74 54 Q38 66 6 44Z" fill="${c}"/><path d="M22 46 l6-11 6 11 6-12 6 12 6-11 6 11" fill="#fff"/><circle cx="30" cy="36" r="4" fill="#061224"/>`,
    crab: `<ellipse cx="50" cy="52" rx="22" ry="15" fill="${c}"/><circle cx="16" cy="34" r="11" fill="${c}"/><circle cx="84" cy="34" r="11" fill="${c}"/><path d="M10 30 l12 6-12 5Z M90 30 l-12 6 12 5Z" fill="#061224"/><circle cx="42" cy="42" r="3.5" fill="#061224"/><circle cx="58" cy="42" r="3.5" fill="#061224"/><path d="M30 64 l-10 8 M70 64 l10 8 M38 66 l-6 9 M62 66 l6 9" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`,
    tooth: `<path d="M8 30 Q50 10 92 30 Q86 58 50 62 Q14 58 8 30Z" fill="#0b2148" stroke="${c}" stroke-width="4"/><path d="M50 58 L42 26 q8-8 16 0Z" fill="#fff"/><circle cx="24" cy="34" r="3" fill="${c}"/><circle cx="76" cy="34" r="3" fill="${c}"/>`,
    needlefish: `<path d="M6 46 L70 34 L96 46 L70 54Z" fill="${c}"/><path d="M70 34 L96 46 L70 54Z" fill="#f5b93f"/><path d="M30 38 l8-12 4 14Z" fill="${c}"/><circle cx="22" cy="44" r="3.5" fill="#061224"/>`,
    bloodfin: `<path d="M10 50 Q44 24 84 44 L94 34 L90 52 L94 68 L80 58 Q40 70 10 50Z" fill="${c}"/><path d="M44 30 l10-18 8 20Z" fill="#f5b93f"/><path d="M28 52 l5-9 5 9 5-10 5 10" fill="#fff"/><circle cx="26" cy="44" r="3.5" fill="#061224"/>`,
    mawmother: `<circle cx="48" cy="44" r="30" fill="${c}"/><path d="M24 52 q24 18 48 0 l-6 10-6-8-6 9-6-9-6 8-6-9Z" fill="#fff"/><path d="M62 20 q14-12 20-2" fill="none" stroke="${c}" stroke-width="5"/><circle cx="84" cy="16" r="6" fill="#f5b93f"/><circle cx="36" cy="36" r="4" fill="#061224"/>`,
    driftpod: `<ellipse cx="50" cy="44" rx="26" ry="18" fill="${c}"/><path d="M30 34 q20-14 40 0" fill="none" stroke="#061224" stroke-width="4"/><path d="M50 62 q-4 10-12 12 M50 62 q2 12 10 14" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="42" cy="42" r="3.5" fill="#061224"/><circle cx="58" cy="42" r="3.5" fill="#061224"/>`,
    anchorkelp: `<path d="M50 10 v44" stroke="#c8d6e8" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="10" r="6" fill="none" stroke="#c8d6e8" stroke-width="5"/><path d="M22 44 q4 22 28 22 q24 0 28-22 l-10 4 M22 44 l10 4" fill="none" stroke="#c8d6e8" stroke-width="7" stroke-linecap="round"/><path d="M36 22 q-14 8-10 24 M64 22 q14 8 10 24" stroke="${c}" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    sprite: `<circle cx="50" cy="30" r="13" fill="${c}"/><path d="M50 43 q-16 14-8 30 M50 43 q0 18 6 30 M50 43 q16 12 10 28" stroke="${c}" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="45" cy="28" r="3" fill="#061224"/><circle cx="55" cy="28" r="3" fill="#061224"/><path d="M38 20 q-10-8-16-2 M62 20 q10-8 16-2" stroke="#f5b93f" stroke-width="4" fill="none"/>`,
    turtle: `<ellipse cx="50" cy="48" rx="30" ry="20" fill="${c}"/><path d="M28 44 h44 M38 34 v26 M62 34 v26" stroke="#061224" stroke-width="4"/><circle cx="84" cy="42" r="8" fill="${c}"/><circle cx="86" cy="40" r="2.5" fill="#061224"/><path d="M26 62 l-10 8 M74 62 l10 8" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`,
    ram: `<rect x="22" y="34" width="44" height="26" rx="8" fill="${c}"/><path d="M66 40 l22 7-22 7Z" fill="#f5b93f"/><circle cx="34" cy="42" r="4" fill="#061224"/><circle cx="50" cy="42" r="4" fill="#061224"/><path d="M28 60 l-6 12 M58 60 l4 12" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`,
    veil: `<path d="M16 14 q10 30 0 52 M34 10 q12 34 2 60 M52 14 q10 30 0 52 M70 10 q12 34 2 60 M86 16 q8 26 0 46" stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="50" cy="40" r="9" fill="#f5b93f"/>`,
    motherreef: `<path d="M50 70 V34 M50 48 L30 30 M50 42 L70 24 M30 30 l-8-12 M70 24 l4-14 M50 34 l-2-16" stroke="${c}" stroke-width="8" stroke-linecap="round"/><circle cx="22" cy="16" r="5" fill="#f5b93f"/><circle cx="74" cy="8" r="5" fill="#f5b93f"/><circle cx="48" cy="16" r="5" fill="#f5b93f"/>`,
    clam: `<path d="M14 56 Q50 18 86 56 Q50 68 14 56Z" fill="${c}"/><path d="M22 52 Q50 30 78 52" fill="none" stroke="#061224" stroke-width="4"/><circle cx="50" cy="46" r="9" fill="#fff"/><circle cx="47" cy="43" r="3" fill="#cfe8ff"/>`,
    eel: `<path d="M10 58 Q34 20 58 44 Q76 62 92 30" fill="none" stroke="${c}" stroke-width="11" stroke-linecap="round"/><circle cx="90" cy="28" r="8" fill="${c}"/><circle cx="92" cy="26" r="2.5" fill="#061224"/><circle cx="30" cy="36" r="3" fill="#f5b93f"/><circle cx="52" cy="48" r="3" fill="#f5b93f"/><circle cx="70" cy="50" r="3" fill="#f5b93f"/>`,
    shoal: `<path d="M14 34 q14-10 26 0 q-12 10-26 0Z M48 24 q14-10 26 0 q-12 10-26 0Z M30 52 q14-10 26 0 q-12 10-26 0Z M62 46 q12-8 22 0 q-10 8-22 0Z" fill="${c}"/><circle cx="20" cy="33" r="2" fill="#061224"/><circle cx="54" cy="23" r="2" fill="#061224"/><circle cx="36" cy="51" r="2" fill="#061224"/>`,
    jelly: `<path d="M24 44 a26 22 0 0 1 52 0Z" fill="${c}"/><path d="M30 44 q-4 16 2 26 M44 46 q-2 16 2 26 M58 46 q2 16-2 26 M70 44 q4 16-2 26" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="50" cy="30" r="7" fill="#f5b93f"/>`,
    angler: `<circle cx="46" cy="46" r="28" fill="${c}"/><path d="M24 54 q22 16 44 0 l-5 9-6-7-6 8-6-8-6 7-5-9Z" fill="#fff"/><path d="M58 22 q16-14 24-4" fill="none" stroke="${c}" stroke-width="5"/><circle cx="84" cy="16" r="7" fill="#f5b93f"/><circle cx="34" cy="38" r="4" fill="#061224"/>`,
    seahorse: `<path d="M62 12 q14 6 8 18 q-4 8-14 8 q12 4 10 16 q-2 14-16 14 q-12 0-12-10" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round"/><circle cx="64" cy="14" r="3" fill="#061224"/><path d="M52 34 l-14-6 4 14Z" fill="#f5b93f"/>`,
    squid: `<path d="M50 10 q20 16 14 38 l-28 0 q-6-22 14-38Z" fill="${c}"/><path d="M36 48 q-8 14-2 24 M46 50 q-4 14 2 24 M56 50 q4 14-2 24 M64 48 q8 14 2 24" stroke="${c}" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="42" cy="34" r="3.5" fill="#061224"/><circle cx="58" cy="34" r="3.5" fill="#061224"/><path d="M70 58 q14 4 16 14 q-12 2-18-6Z" fill="#3a2a5a"/>`,
    ray: `<path d="M50 22 Q88 34 94 52 Q66 62 50 58 Q34 62 6 52 Q12 34 50 22Z" fill="${c}"/><path d="M50 58 q2 14-4 20" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="40" cy="44" r="3" fill="#061224"/><circle cx="60" cy="44" r="3" fill="#061224"/>`,
    star: `<path d="M50 8 l9 24 26 2-20 16 7 25-22-14-22 14 7-25-20-16 26-2Z" fill="#f5b93f"/><circle cx="50" cy="42" r="6" fill="${c}"/>`,
  };
  return `<svg viewBox="0 0 100 80" class="creature-art" aria-hidden="true">${art[artKey] || art.star}</svg>`;
}

// ---------- captain portraits: large illustrated busts ----------
function captainPortraitSvg(portraitKey) {
  if (portraitKey === 'grosk') {
    return `<svg viewBox="0 0 240 170" class="portrait-art" aria-hidden="true">
      <rect width="240" height="170" fill="#123524"/>
      <ellipse cx="120" cy="118" rx="72" ry="46" fill="#2fe6a8"/>
      <path d="M52 108 h136 M78 84 v58 M162 84 v58" stroke="#0d5c40" stroke-width="7"/>
      <circle cx="46" cy="76" r="30" fill="#2fe6a8"/><circle cx="194" cy="76" r="30" fill="#2fe6a8"/>
      <path d="M28 64 l34 16-32 14Z M212 64 l-34 16 32 14Z" fill="#061224"/>
      <circle cx="100" cy="100" r="8" fill="#061224"/><circle cx="140" cy="100" r="8" fill="#061224"/>
      <path d="M92 132 q28 12 56 0" stroke="#061224" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M120 58 l8 14 16 2-12 11 3 16-15-8-15 8 3-16-12-11 16-2Z" fill="#f5b93f"/>
      <path d="M70 150 l-16 14 M170 150 l16 14" stroke="#2fe6a8" stroke-width="9" stroke-linecap="round"/>
    </svg>`;
  }
  if (portraitKey === 'undertow') {
    return `<svg viewBox="0 0 240 170" class="portrait-art" aria-hidden="true">
      <rect width="240" height="170" fill="#0a1030"/>
      <path d="M120 16 Q196 40 214 96 Q160 128 120 122 Q80 128 26 96 Q44 40 120 16Z" fill="#4a2a7a"/>
      <path d="M120 122 q4 26-8 42" stroke="#4a2a7a" stroke-width="10" fill="none" stroke-linecap="round"/>
      <circle cx="92" cy="82" r="9" fill="#b78bff"/><circle cx="148" cy="82" r="9" fill="#b78bff"/>
      <circle cx="92" cy="82" r="3.5" fill="#061224"/><circle cx="148" cy="82" r="3.5" fill="#061224"/>
      <path d="M84 108 q36 16 72 0" stroke="#b78bff" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M60 52 q-16 22-10 44 M180 52 q16 22 10 44" stroke="#b78bff" stroke-width="5" fill="none" opacity=".6"/>
      <circle cx="120" cy="34" r="7" fill="#f5b93f"/>
    </svg>`;
  }
  // Morrow, the Angler Queen: lure light, teeth, coral crown
  return `<svg viewBox="0 0 240 170" class="portrait-art" aria-hidden="true">
    <rect width="240" height="170" fill="#2a1230"/>
    <circle cx="196" cy="30" r="26" fill="#f5b93f" opacity=".25"/>
    <path d="M128 52 Q168 8 196 26" fill="none" stroke="#b78bff" stroke-width="8" stroke-linecap="round"/>
    <circle cx="198" cy="28" r="12" fill="#f5b93f"/>
    <ellipse cx="108" cy="104" rx="76" ry="58" fill="#b78bff"/>
    <path d="M38 96 q-18 4-24 20 q14 6 26-2Z M178 96 q18 4 24 20 q-14 6-26-2Z" fill="#8a5ce0"/>
    <path d="M40 112 q68 44 136 0 l-9 22-13-15-12 18-13-18-12 17-13-17-12 16-13-17-12 15Z" fill="#fff"/>
    <path d="M52 104 q56 30 112 0" fill="none" stroke="#4a2a7a" stroke-width="4"/>
    <circle cx="76" cy="86" r="10" fill="#061224"/><circle cx="140" cy="86" r="10" fill="#061224"/>
    <circle cx="79" cy="83" r="3.5" fill="#fff"/><circle cx="143" cy="83" r="3.5" fill="#fff"/>
    <path d="M60 70 q14-8 28-2 M128 68 q14-6 28 2" stroke="#4a2a7a" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M58 52 l10-20 10 16 12-24 12 22 12-18 10 20" fill="none" stroke="#ff5a7a" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M36 140 q-14 8-20 22 M180 140 q14 8 20 22" stroke="#b78bff" stroke-width="9" fill="none" stroke-linecap="round"/>
    <circle cx="52" cy="128" r="4" fill="#f5b93f"/><circle cx="164" cy="128" r="4" fill="#f5b93f"/>
  </svg>`;
}

function crownLureArtSvg() {
  return `<svg viewBox="0 0 200 110" class="crown-art" aria-hidden="true">
    <circle cx="164" cy="24" r="22" fill="#f5b93f" opacity=".25"/>
    <path d="M104 44 Q140 2 164 20" fill="none" stroke="#b78bff" stroke-width="7" stroke-linecap="round"/>
    <circle cx="166" cy="22" r="10" fill="#f5b93f"/>
    <path d="M30 78 L44 34 L68 62 L88 26 L108 62 L132 34 L146 78Z" fill="#f5b93f"/>
    <path d="M30 78 h116 v12 h-116Z" fill="#d99a26"/>
    <circle cx="58" cy="70" r="6" fill="#ff5a7a"/><circle cx="88" cy="66" r="7" fill="#39e6d6"/><circle cx="118" cy="70" r="6" fill="#b78bff"/>
  </svg>`;
}

function cardBackSvg() {
  return `<svg viewBox="0 0 100 80" class="creature-art" aria-hidden="true">
    <path d="M50 12 q26 24 0 56 q-26-32 0-56Z" fill="#123a66"/>
    <path d="M50 24 q14 14 0 32 q-14-18 0-32Z" fill="#39e6d6" opacity=".7"/>
    <text x="50" y="48" text-anchor="middle" font-size="22" font-weight="bold" fill="#f5b93f">?</text>
  </svg>`;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SUITS, SUIT_ORDER, LANES, CARD_POOL, CARD_BY_ID, PLAYER_STARTER_DECK, CAPTAINS, CAMPAIGN_ORDER, RELICS, RELIC_BY_ID, COMBO_DEFS };
}
