# ULTRAGUY: DOUBLE SIDED

A roguelite deckbuilder in the world of [Ultraguy 3D](https://github.com/jadgowen/ultraguy3d). TypeScript and Vite, no
engine; built in rounds, like the others.

**Every card has two sides.** Play one and it turns over: next time you draw it, you get its back. The backs start out
BLANK, and you win something to draw on one after every fight.

There's a second card game on the title: **FLIPSIDE**, three by three, against eleven people with their own house rules.

Live at https://cards.ultraguy.net/.

```bash
npm install
npm run dev        # http://localhost:5175 (5173 is the 2D game's, 5174 is 3D's)
npm test
npm run balance    # a bot plays 3000 runs, and says where it lost; then 40 whole careers, and how fast they get on
scripts/ship.sh "What changed, in a line"   # check, commit, push, deploy, and wait till it's live
```

## Layout
- `src/game/`: the rules. Pure (no DOM), all plain data, so a run can be saved mid-fight and a bot can play it.
  - `cards.ts`: every front and every back, as lists of effects. **Add a card here**; what's printed on it writes itself.
  - `matches.ts`: the fronts and backs that go together, and what they get for it.
  - `words.ts`: the printing: card text, the glossary, what a foe says it'll do.
  - `enemies.ts`: who's in the way, their moves, and which turn up together.
  - `places.ts`: where a run goes, act by act: who's there, who's in charge of it, what plays.
  - `daily.ts`, `twists.ts`: the run of the day, and its odd rules.
  - `pages.ts`: the Creator's notebook.
  - `carry.ts`: a whole game as a line of text, to move it.
  - `heroes.ts`: who you can be, and what's different about them.
  - `events.ts`: things that happen on the way, and what each choice does.
  - `fight.ts`: a fight, a turn at a time. Reports what happened as `events`.
  - `forecast.ts`: what a card'd do, before you play it.
  - `dares.ts`: what some fights dare you to do.
  - `stickers.ts`: the stickers, which work once.
  - `tools.ts`: the tools (relics): who they came off, and what they say they do. What they really do is in `fight.ts`.
  - `run.ts`: the map, rewards, bolts, RIVET'S and his prices, DOT'S, and what stage a run's at.
  - `kit.ts`: what you can set out with: the Drawing Board's upgrades, the neighbours, and the layers (harder runs).
  - `career.ts`: what's kept from run to run: ink, stars, notes, and what a run was worth.
  - `rng.ts`: chance, from a seed in the run: same seed, same run.
- `src/flipside/`: FLIPSIDE, the other card game, off Dot's table in Ultraguy 3D: its rules, 66 cards, eleven players, Cup and words. Pure, and nothing to
  do with a run. `src/ui/flipside.ts` is its table and pages.
- `src/ui/`: the screens. `battle.ts` acts out a fight's events; `career.ts` is what's between runs; `screens.ts` is everything else; `art.ts` has the card
  drawings (inked on a front, pencilled on a back) and the portraits.
- `src/save.ts`: the run in progress, the career, and the settings. When what a run holds
  changes, bump `VERSION` in `run.ts` and bring old saves along in `upToDate` (or let them drop).
- `src/ui/gains.ts`: acts out whatever's just changed in a run, between fights: backs drawn, cards got and lost, bolts, life.
- `src/ui/fx.ts`: what flies about: scraps, shots, rings, screens arriving. All for show, and none of it for anybody who's asked for less movement.
- `public/`: portraits (`cards.webp`), you in a fight (`poses.webp`), effects and most of the music, from Ultraguy 3D.
- `scripts/music.mjs`: the game's own music, written as code (`node scripts/music.mjs`, needs `lame`): the title, the map, DOWNTOWN's fights, and losing.
- `tests/bot.ts`: the careful beginner that plays for `balance` and the tests.
- `docs/plan.md`: what's built, and what's next.
