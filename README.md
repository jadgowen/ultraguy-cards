# ULTRAGUY: DOUBLE SIDED

A roguelite deckbuilder in the world of [Ultraguy 3D](https://github.com/jadgowen/ultraguy3d). TypeScript and Vite, no
engine; built in rounds, like the others.

**Every card has two sides.** Play one and it turns over: next time you draw it, you get its back. The backs start out
BLANK, and you win something to draw on one after every fight.

Live at https://jadgowen.github.io/ultraguy-cards/.

```bash
npm install
npm run dev        # http://localhost:5175 (5173 is the 2D game's, 5174 is 3D's)
npm test
npm run balance    # a bot plays 3000 runs, and says where it lost and what each fight cost
scripts/ship.sh "What changed, in a line"   # check, commit, push, deploy, and wait till it's live
```

## Layout
- `src/game/`: the rules. Pure (no DOM), all plain data, so a run can be saved mid-fight and a bot can play it.
  - `cards.ts`: every front and every back, as lists of effects. **Add a card here**; what's printed on it writes itself.
  - `words.ts`: the printing: card text, the glossary, what a foe says it'll do.
  - `enemies.ts`: who's in the way, their moves, and which turn up together.
  - `fight.ts`: a fight, a turn at a time. Reports what happened as `events`.
  - `tools.ts`: the tools (relics): who they came off, and what they say they do. What they really do is in `fight.ts`.
  - `run.ts`: the map, rewards, bolts, RIVET'S and his prices, DOT'S, and what stage a run's at.
  - `rng.ts`: chance, from a seed in the run: same seed, same run.
- `src/ui/`: the screens. `battle.ts` acts out a fight's events; `screens.ts` is everything else; `art.ts` has the card
  drawings (inked on a front, pencilled on a back) and the portraits.
- `src/save.ts`: the run in progress, and the odds and ends kept between runs. When what a run holds
  changes, bump `VERSION` in `run.ts` and bring old saves along in `upToDate` (or let them drop).
- `public/`: portraits (`cards.webp`), music and effects, all from Ultraguy 3D.
- `tests/bot.ts`: the careful beginner that plays for `balance` and the tests.
- `docs/plan.md`: what's built, and what's next.
