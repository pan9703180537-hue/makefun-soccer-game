# Greenfield Cup

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/pan9703180537-hue/makefun-soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/pan9703180537-hue/makefun-soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Greenfield Cup is an original 5-a-side soccer game: the Meadow Foxes take on the Harbor Gulls in a two-minute match on a striped village pitch. You play the Foxes' number 9, the yellow-ringed striker — chase the ball, dribble past defenders, shoot for the corners, and mind the clock: whoever leads at full time takes the cup.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That hands the game in to `out/` (game/, screenshots/ and dossier.json). To play it, serve the static game and open it in a desktop browser:

```sh
node serve.ts
# then open http://localhost:8080
```

Play with keyboard and mouse: WASD or arrow keys to run, SPACE to shoot, SHIFT or X to pass to the best-placed teammate, click anywhere to shoot toward that spot. ENTER kicks off, R restarts after full time. Goals, tackles, keeper rushes and the final whistle all happen live; the scoreboard and clock sit at the top of the screen.

## How it is built

- `game/` — the playable game, plain static files, no build step and no network request: `index.html` plus ES modules under `game/src/`, one job each: `config.js` (pitch geometry and tuning), `random.js` (seeded RNG so a screenshot seed always stages the same frame), `world.js` (players, ball physics, tackling, goals, the two-minute clock), `input.js` (keyboard and mouse), `render.js` (pitch, players, ball, scoreboard and screens), `shots.js` (the staged scenes behind the screenshots), `main.js` (fixed-step loop, plus a tiny synthesized whistle/kick sound made only after the player presses a key).
- `screenshots/` — four captures of the game itself: the title kick-off, open play, a goal celebration, and full time.
- `main.ts` — the hand-in program (Node 22, standard library only): copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored `vendor/makefun-game.ts`, byte for byte as the gate rebuilds it. Two runs write identical bytes.

---

<sub>Entered on [make.fun](https://make.fun/?ref=w1xgqbsc&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
