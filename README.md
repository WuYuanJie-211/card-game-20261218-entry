# BRINECROWN — Duel of the Drowned Court

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/WuYuanJie-211/card-game-20261218-entry/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/WuYuanJie-211/card-game-20261218-entry/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

BRINECROWN is a three-lane card duel beneath the waves, built for the [make.fun best card game bounty](https://make.fun/bounty/best-card-game-20261218-0000). The rival court shows its intent before you place a card — read it, counter it, and sweep the lanes.

## The game

- **Three lanes** — SURFACE, REEF, TRENCH, glowing water columns under a layered ocean scene. Each round you have **6 Tide** and a hand of 5 big illustrated cards; stage at most 1 card per lane (cost 1–3), then **REVEAL**. Lanes resolve left to right: higher POWER wins the lane and deals the difference as damage. Ties deal nothing, unless a card holds.
- **Counter wheel**: FANG ▲ beats KELP ≋ beats LURE ✦ beats FANG. Countering adds **+2 POWER**, lights the COUNTER chip, and the wheel diagram highlights the live counter.
- **Rotating lane currents**: every round one lane carries a current chip (+1 POWER to one suit there), applied in the preview math and at reveal.
- **Combos** ride on the lanes as glow tags: SCHOOL (3 suits in play, +1 each), PINCER (same suit in 2+ lanes, +1 each), TIDE SWEEP (win all 3 lanes, +4 damage), LUCKY DIP (win a lane with a 1-cost card, draw 1).
- **24-card pool**, 8 per suit, from Snapjaw and Driftpod to Leviathan's Tooth and the Drowned Star — every card has a job: Tide refunds, ink debuffs, counter bonuses, draws, heals, and lose-lane stings. Your deck is 18 cards.
- **Three captains** with signature rules: Captain Morrow plays OPEN BOOK (her cards stage face-up), Bailiff Grosk fights TWO-FRONT (2 cards in one lane from round 3), and The Undertow wages TIDE OF WAR (+1 Tide every other round, 40 LIFE). The rival AI commits before you stage, reads the suits you showed last round, and never reacts mid-round.
- **THE DESCENT**: an 8-duel campaign (LIFE scales 30/34/40 by captain). After each win, draft 1 of 3 relics — Tideglass Lens, Barnacle Plate, Siren's Scale, Current Bell, Deep Net, Second Wind. Beat The Undertow to take the Brinecrown; lose once and the tide takes you.
- **Coach tools**: the TIDE READ kill-chain previews exact lane-by-lane damage and flashes on LETHAL, with a damage arrow into the rival LIFE; HINT exhaustively searches every legal staging and plays the best line; UNDO refunds your last card; a one-line coach tip tracks the state.

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static server: `node serve.ts`). No build step, no network requests, system fonts only, all art is inline SVG. Mouse: click a card, then a lane; click a staged card to take it back. Keyboard: 1–6 pick a card, arrow keys choose a lane, Enter stages, Q/W/E stage straight to a lane, Space reveals, U undo, H hint, M sound toggle.

Screenshots are taken with `?shot=clash|title|win|loss` URL flags that seed each screen through the real engine, so every number on the frame is the game's own math.

## Layout

- `game/index.html` — 1280×480 stage: clash screen (portrait, lanes, hand, kill-chain), title, win/relic-draft, loss, crown and rules screens
- `game/css/brine.css` — ocean scene, big illustrated cards, lane columns, slim wheel-and-REVEAL rail
- `game/js/data.js` — 24-card pool, decks, captain signatures, relics, creature and portrait SVG art
- `game/js/engine.js` — lane currents, counter/combo power math, kill-chain preview, exhaustive hint search, captain AIs, AI-vs-AI sim
- `game/js/ui.js` — campaign flow, relic draft, rendering, damage arrow, input, sound
- `game/js/shots.js` — seeded screenshot states
- `main.ts` — hand-in program: stages `game/` and `screenshots/`, writes `dossier.json`
- `vendor/makefun-game.ts` — make.fun's library, copied from the kit unchanged

## Verify

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`out/dossier.json` is what the scorer rebuilds and compares byte for byte.
