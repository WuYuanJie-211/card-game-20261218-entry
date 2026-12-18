# One Beat Ahead — stack your deck, then be right

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/WuYuanJie-211/card-game-20261218-entry/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/WuYuanJie-211/card-game-20261218-entry/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

One Beat Ahead is an original card duel built for the [make.fun best card game bounty](https://make.fun/bounty/best-card-game-20261218-0000). You don't win with the biggest card — you win by stacking your own deck, then being right about what you drew.

## The game

- **44-card deck**, four suits (♠ spade, ◆ diamond, ♥ heart, ♣ club) at values 1–6, plus Raw stones (wild 7s), Bolts (+1 tokens), Banker notes, Tipsy cards, a Crown, and one Steward who always finds his way back to your hand.
- **Two piles each**: CUT (♠◆) and SET (♥♣). On-suit cards count full, off-suit count half — the right card on the wrong pile is worth less.
- **Land on 7**: your better pile is your round score; overshooting hurts twice. Exactly 7 with a Bolt in play is a **BIG SEVEN** and takes the round outright.
- **STACK** once a round: look at the top two cards of your deck and reorder them. That one decision is the whole game.
- **Bluff with your discard**: the top of your discard pile stays face-up. The Banker reads it — sometimes wrong.
- First to **3 round wins** takes the match. One **lifeline** per match replays a round you lost. Ties go to the Banker in rounds 1–2, to you from round 3 on.

The Banker is an honest opponent: he never sees your hand, never looks past the top two cards of his own deck, holds his Bolts back until a pile sits at 5–6, and one time in five discards a high card as a lie.

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static server: `node serve.ts`). No build step, no network requests, system fonts only, all graphics are DOM and CSS. Keyboard: 1–5 pick a card, C / T choose a pile, Enter plays, S stacks.

Screenshots are taken with `?shot=title|table|win|loss` URL flags that jump straight to each screen with a seeded state.

## Layout

- `game/index.html` — shell, mount points, script order
- `game/css/table.css` — 1280×720 stage, piles, stamps, overlays
- `game/css/cards.css` — card faces, backs, badges, motion
- `game/js/deck.js` — deck construction, suits, effective values
- `game/js/rules.js` — state, turn flow, scoring, Big Seven
- `game/js/ai.js` — the Banker's three-value model
- `game/js/ui.js` — rendering, mouse and keyboard input
- `game/js/shots.js` — seeded screenshot states
- `main.ts` — hand-in program: stages `game/` and `screenshots/`, writes `dossier.json`
- `vendor/makefun-game.ts` — make.fun's library, copied from the kit unchanged

## Verify

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`out/dossier.json` is what the scorer rebuilds and compares byte for byte.
