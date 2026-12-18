# BRINECROWN — Duel of the Drowned Court

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/WuYuanJie-211/card-game-20261218-entry/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/WuYuanJie-211/card-game-20261218-entry/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

BRINECROWN is a three-lane card duel beneath the waves, built for the [make.fun best card game bounty](https://make.fun/bounty/best-card-game-20261218-0000). The rival court shows its intent before you place a card — read it, counter it, and sweep the lanes.

## The game

- **Three lanes** — SURFACE, REEF, TRENCH. Each round you have **6 Tide** and a hand of 5; place at most 1 card per lane (cost 1–4), then **REVEAL**. Lanes resolve left to right: higher POWER wins the lane and deals the difference as damage. Ties deal nothing.
- **Counter wheel**: FANG ▲ beats KELP ≋ beats LURE ✦ beats FANG. Countering adds **+2 POWER** and lights the COUNTER banner.
- **Combos**: PINCER (same suit in 2+ lanes, +1 POWER each), SCHOOL (3 different suits, +1 each), TIDE SWEEP (win all 3 lanes, +4 damage), LUCKY DIP (win a lane with a 1-cost card, draw 1).
- **21-card pool** across the three suits, from Snapjaw and Driftpod to Leviathan's Tooth and the Drowned Star — every card has a job: Tide refunds, lane debuffs, counter bonuses, draws, and lose-lane stings.
- **Three captains** with different intent styles: Captain Morrow plays OPEN BOOK (exact card, suit, value, lane shown), Bailiff Grosk fights TWO-FRONT (2 lanes, suits shown, values hidden), and The Undertow wages TIDE OF WAR (announces its combo, 40 LIFE, SWEEP +6). The rival AI commits before you place and never reacts mid-round.
- **THE DESCENT**: an 8-duel campaign. After each win, choose 1 of 3 relics (Tideglass Lens, Barnacle Plate, Siren's Scale, and more). Beat The Undertow to take the Brinecrown; lose once and the tide takes you.
- **Coach tools**: the TIDE READ previews your damage live and flashes on LETHAL; HINT searches every legal placement and plays the best line; UNDO refunds your last card.

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static server: `node serve.ts`). No build step, no network requests, system fonts only, all art is inline SVG. Mouse and keyboard: 1–5 pick a card, Q/W/E place to a lane, Space reveal, U undo, H hint, M mute.

Screenshots are taken with `?shot=clash|title|win|loss` URL flags that jump straight to each screen with a seeded state.

## Layout

- `game/index.html` — 1280×720 stage, table, overlays (title, rules, win, loss)
- `game/css/brine.css` — abyss court styling, cards, lanes, banners
- `game/js/data.js` — card pool, decks, captains, relics, SVG art
- `game/js/engine.js` — power/combo/effect resolution, hint search, rival AI
- `game/js/ui.js` — campaign state, rendering, input, sound
- `game/js/shots.js` — seeded screenshot states
- `main.ts` — hand-in program: stages `game/` and `screenshots/`, writes `dossier.json`
- `vendor/makefun-game.ts` — make.fun's library, copied from the kit unchanged

## Verify

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`out/dossier.json` is what the scorer rebuilds and compares byte for byte.
