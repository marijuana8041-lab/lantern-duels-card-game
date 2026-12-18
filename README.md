# lantern-duels-card-game

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/marijuana8041-lab/lantern-duels-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/marijuana8041-lab/lantern-duels-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Lantern Duels** — an original three-lane card battler. Out-duel four Lantern Keepers: play units into lanes, block the big attacker or race the open lane, chain cards of one suit (Ember ▲, Tide ●, Grove ◆, Star ★) for bonus attack and score, and spend growing dawn energy on 24 original cards with Swift, Ward, Grow, Spark, Bloom and trick effects. The keeper AI blocks lethal lanes, values efficient bodies and holds its tricks until they matter — readable enough to counter, sharp enough to punish greed. Three difficulties, mulligan, fatigue, synthesized sound, keyboard (1–7, A/S/D, Enter) and touch support, score carried through all four duels.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

The game is static files under `game/` with no build step and no network requests; any static HTTP server works. `main.ts` hands the entry in (copies `game/` and `screenshots/` to `/output` and writes the dossier).

## Layout

- `game/src/cards.js` — the 24-card pool, four suits, four keepers
- `game/src/engine.js` — pure match rules and the keeper AI (no DOM)
- `game/src/render.js` — heroes, lanes, cards, floating combat text
- `game/src/main.js` — screens, input, turn flow
- `game/src/audio.js` — WebAudio-synthesized sound, no audio files
- `screenshots/` — battle, title, victory and defeat, rendered by the game itself (`?shot=battle|title|win|loss&seed=7`)

---

<sub>Entered on [make.fun](https://make.fun/?ref=4xn0pfy8&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
