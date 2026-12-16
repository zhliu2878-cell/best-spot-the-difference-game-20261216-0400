# Lantern Alley — Spot the Seven

[![Competition](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![Rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/zhliu2878-cell/best-spot-the-difference-game-20261216-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![Reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/zhliu2878-cell/best-spot-the-difference-game-20261216-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)

A spot-the-difference game in four hand-drawn picture pairs. Each scene is
painted twice from the same canvas code — once as the original and once with
exactly seven quiet changes — and you click either picture to ring every
difference you find.

## Scenes

1. **Night Market** — lanterns, stalls, a crescent moon and a cat on a crate.
2. **Aquarium Reef** — a turtle, a treasure chest, corals and a jellyfish.
3. **Bakery Window** — cupcakes, a layer cake, a pretzel and a sleeping cat.
4. **Mountain Station** — a little train under snowy peaks.

## How to play

- Click a spot on either picture. A teal ring marks each difference found on
  both sides, and the counter shows how many remain.
- Scoring: 100 points per find, +25 for each step of your streak. A miss
  costs 25 points and adds 3 seconds; a hint costs 50 and circles one
  remaining difference (3 hints per scene).
- Keyboard: arrow keys move the crosshair, Enter marks, Tab switches picture,
  H hints, P pauses, R restarts, 1–4 jump between scenes.
- Finish a scene for a star rating based on time, misses and hints. Sound is
  synthesized in the browser; there are no audio files and no network calls.

## Run it

Serve the `game/` folder with any static file server, or from this repository:

```sh
node serve.ts
```

then open http://localhost:8080. Deep links such as
`?scene=1&found=0,2,4` open a scene mid-game.

## Hand-in

`node main.ts` copies `game/` and `screenshots/` to the output directory
(`MAKEFUN_OUTPUT_DIR`, default `/output`) and writes `dossier.json` with the
vendored make.fun library in `vendor/makefun-game.ts`.
