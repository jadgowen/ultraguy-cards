# DOUBLE SIDED: the plan

## The idea
UG3D ends with everybody going off to finish the backs of things. This is that, as a deck: fronts are done, backs are
blank, and a run is you deciding what goes on them.

## Built
1. **Act 1, DOWNTOWN.** Eight stops: fights, one DOT'S on the way and one before the end, THE WRECKER in one lane (always
   avoidable), and VERTEX. UltraGuy, 70 life, 3 energy, 5 cards a turn. 27 cards (4 of them starters), 17 backs to draw,
   6 machines. Saved as you go, mid-fight included. Mouse, touch, keyboard.
   - Balance, for the bot: wins about 35%; about 21% if it never draws a back. Nearly every loss is to VERTEX.
2. **Tools, bolts and RIVET'S.** Thirteen tools, one off each of UG3D's lieutenants, each a rule for the whole run. THE
   WRECKER has two on it (take one); RIVET sells three, with cards, backs, and a rubbing out. Everybody gets to RIVET'S, at
   the sixth stop of nine now. Every fight pays bolts: about 65 by then, about 100 by way of THE WRECKER; a tool's 55 to 95.
   - Four cards gave up their names to tools: BIG SWING, GRAPPLE, FORCE FIELD, SPRING HEELS.
   - VERTEX went from 130 life to 152 to match. The bot wins about 35%, with one tool a run or so; against VERTEX, 29% with none and 38 to 71% with one or more.
   - Bolts from the fight after RIVET'S have nothing to go on until there's an Act 2.

3. **The book: getting somewhere between runs.** Every run earns INK, won or lost. No timers, no streaks, no lucky dips:
   every price and what it buys is on show, and it can be finished.
   - **The Drawing Board**: 8 upgrades, 22 ranks (life, looking again, bolts, oranges, backs already drawn, RIVET'S prices,
     better BLANKS, a tool to start with).
   - **Neighbours**: six, each bringing a card and a back; three bring a tool too. The next costs more, whoever it is.
   - **Stars**: 10, 30 and 60 plays of a card. At three its front's a little better for good.
   - **Layers**: ten, each on top of the last, each opened by winning on the one above. 15% more ink a layer.
   - **Notes**: 17 things to try, each paying once.
   - For the bot: everything's bought by about run 27, and the bottom layer's open by about run 35. With nothing bought it
     wins 40% at the top and 1% on layer 5; with everything, 100% at the top, 50% on layer 8, 14% on layer 10.
   - POWERS are used up when played now, and from turn 15 everyone in your way gains 1 POWER a turn: with enough SHIELD, a
     fight could go on for ever.

4. **Act 2: a choice of three.** Beat VERTEX and RIVET's Hauler takes you to one of two places out of MERIDIAN CITY (EDGE), THE
   REEF (FACE) and THE LIGHTHOUSE (RAY). Fourteen new machines, a big one each (SNIPS, LURE, INDEX), eight stops. They play
   tricks on the two sides of your cards: GLANCING off fronts or backs, PINNING cards so they don't turn over, rubbing out
   backs for the fight, SPIKES, hits that go straight through a SHIELD, GLITCHES. Where's what: `src/game/places.ts`.

5. **Act 3: BEHIND THE WORLD, and CULL.** Seven stops, seven new machines, one of three big ones (CURSOR, Z-FIGHT, TESSELLATE).
   CULL goes in three takes, and deletes cards you leave in your hand (for the fight). Beating it is what winning is now, and what
   opens a layer. For the bot: 4% with nothing bought, about 25% with half, 43% with all of it.

6. **Events.** Sixteen things that can happen at a ? on the map, each with a choice that says what it costs before you make it.
   Where: `src/game/events.ts`. The book keeps a list of the ones you've seen. For the bot, who chooses at random: 6% with
   nothing bought, 33% with half, 60% with all of it.

7. **RIVET and PIP.** RIVET (56 life, comes once you've beaten VERTEX) puts up TURRETS, which shoot somebody for 2 at the end of
   every turn. PIP (54 life, comes once you've beaten EDGE, FACE or RAY) draws 6 cards and saves up SPARK, which all goes on the
   next attack. Each has fourteen cards or so and three backs nobody else is offered; ULTRAGUY kept nine of the old ones to
   himself. Who's who: `src/game/heroes.ts`. For the bot, with nothing bought, then everything: ULTRAGUY 6% and 60%, RIVET 11%
   and 66%, PIP 7% and 70%.

8. **More to find.** Thirteen cards, five backs, nine tools. Two new ideas: KEPT cards stay in your hand when your turn ends, and
   some cards do something WHENEVER THEY'RE TURNED OVER, played or not. For the bot, nothing bought and then everything:
   ULTRAGUY 7% and 56%, RIVET 12% and 70%, PIP 12% and 68%.

9. **More to spend ink on.** Four more upgrades (A LONGER SHELF, A BLANKET IN THE CAB, STAY A WHILE, SECOND WIND), a second deck for
   everybody (120 ink each, swapped on the title), and four deeper layers, 14 in all, with GLITCHES and thinner pay down there.
   For the bot, everything's bought by about run 16, and it's at layer 10 by run 25. With all of it: 90% on the top layer, 46%
   on layer 5, 4% on 10, 1% on 14.

10. **More places.** Once you've beaten VERTEX, a run can start in THE MARSH (FOG) or TOY TOWN (SCALE) as well as DOWNTOWN; and
   Act 2 has THE TURNING FORTRESS (NORMAL) and CONTINUITY (SPLINE) too. You're always offered two. MESH, SKYBOX and VANTAGE turn up
   behind the world. New tricks: MIST (each one's a hit that misses), and things that mend.

11. **The run of the day.** The date decides who you are, where it goes, and two odd rules out of eight (`src/game/twists.ts`). It's the
   same for everybody, with half the board and everybody home. It keeps your best score, pays ink, and doesn't count for layers.
   The bot wins about half of them.

12. **The notebook, and THE DESK.** Every lieutenant you beat leaves you a page of the Creator's notebook (`src/game/pages.ts`, twelve,
   after UG3D's developer notes). With all of them there's a door behind CULL: go through it, or go home; you've won either way.
   On THE DESK is THE LAST PAGE, which copies whatever you played last: an attack comes back at you (the dearer the harder), a
   skill it shades in, and a BLANK it can't think of anything for. With everything bought, the bot beats it about six times in ten.
   - Lifted, after measuring what every card's worth to the bot: THE WALKER, BIG SWING, COMBO, PLUM, SPARE CELL. CULL's 420 life now.
   - `tests/saves.json`: runs saved by every version there's been. Add two whenever VERSION goes up.

13. **Comforts.** A red number by your life: what it'd cost to end your turn now (`coming` in words.ts, tested against what really
   happens). FIGHTS: QUICK, in the menu. The last dozen runs, in the book. And MOVE YOUR GAME, at the bottom of the book: the lot, as a
   line of text, to paste into another browser (`src/game/carry.ts`).

14. **CULL, to play as**, for whoever finishes THE LAST PAGE. 66 life. DELETES its own cards for the rest of the fight, and what's left
   hits harder for every one that's gone; some of them do something on the way out (`gone`, in cards.ts). Fifteen cards, three backs. When
   the other CULL deletes one of yours, that counts too. For the bot: 13% with nothing bought, 84% with all of it. Not in the run
   of the day: it'd give the ending away.
   - THE LAST PAGE gets bored of BLANKS at turn 15, or you could've stood there handing it them for ever.

   - Random play (30,000 steps, 43 endings, everybody, three sizes) turned up two faults, now fixed: a fight took keys before it was on
     the screen, and every opening hand was dealt twice over itself.

15. **More of the thin parts.** ULTRAGUY has something only he does: pours whatever energy's left into one card (FULL CHARGE, BRACE,
   THE LOT), and three backs of his own, like the others. Six more tools (31), eight more things that happen on the way (24).

16. **No signal, and the home screen.** `public/sw.js` keeps the game once it's been opened; the page itself always comes from the network
    if there is one, so nobody's left on an old build (tried: with the server off, and over a new build). Icons and a manifest. Preview
    `built` serves the real build, since there's no worker in dev.
    - CULL isn't mentioned as somebody to be, nor his cards, deck or notes, till he's turned up.

17. **Every tool weighed** (a bot starting with each, 220 runs apiece). BOBBIN'S THREAD did nothing: it's one card or none now. SNIPS' SNIPS,
    RAY LINE, A SPARE TILE and BOTH AT ONCE lifted. OVERDRIVE costs 1, and ULTRA FORM gives 2 POWER there and then: both were
    worse than not having them.
18. **ODD RULES**, on the title after three runs: turn on any of the fourteen (six of them new, and in the run of the day too) and set out
    as yourself. Pays the same, opens no layers. The bot wins between 19% (SLOW NEWS) and 73% (BOTH HANDS FULL) of them, half bought.

19. **Every screen measured on four phone sizes.** The way out of RIVET'S was off the edge of an ordinary phone. Sideways, your tools covered what
    they were about to do, and the map's labels ran together. END TURN ran off the very smallest.

20. **RIVET'S, PIP'S and CULL'S cards weighed**, as ULTRAGUY'S were. Four made you worse off for having them. PRODUCTION LINE costs 1 and puts a
    TURRET up there and then; THE RED LIGHT costs 1; JUGGLE gives 3 SPARK; DYNAMO, 3 a turn. RIVET has 56 life, to make up for it. No
    fight but CULL stops more than one run in ten, half bought. The endings fit on every phone size.

21. **STICKERS.** Ten of them. They work once, cost no energy, and you can carry three. One fight in four leaves one, anybody big always does, and
    RIVET sells one. With them: STICKER ALBUM on the board, SOMEBODY'S ALBUM on the way, an odd rule, and a note. Everyone in your way has 8% more
    life to make up for it. The red number knows about A DEEP BREATH now.

22. **EVERYBODY**, in THE BOOK: all 56 of them, in shadow till you've beaten them. Then tap one to read all it does. A note for the lot. And the stickers
    weighed: BULLSEYE deals 6 as well, FLAMES gives 3 POWER, THIS WAY UP draws 2 and gives 1 energy, A FRESH SHEET gives 1 energy.

23. **DARES.** A third of ordinary fights come with one ("Win in 3 turns", "Don't play a BLANK"), for 15 to 25 bolts. Nothing happens if you
    don't. Six of them, and a note for doing three in a run.

24. **BACKS THAT HELP THEIR FRONT.** Six: BLEED (3 more damage), LINING (SHIELD as well), PAPERCLIP (KEPT), MARGIN NOTES (draws), CUT-OUT (costs 1 less),
    PRESSED HARD (5 more damage). Before this no back did anything for the card it was on. Choosing where to draw one shows each front as it'd be. Everyone in your way has 11% more life now, not 8%.

25. **And one of those each:** SECOND NATURE (ULTRAGUY: POWER), WIRED IN (RIVET: a TURRET), STATIC (PIP: SPARK), LOOSE END (CULL: goes off when its front's
    DELETED). And nobody hands you a back on a card it'd do nothing for: four events, HEAD START and an odd rule could.

26. **A FIRST RUN, SMOOTHED OUT.** A hint the first time you've a sticker in a fight, and the first time there's a dare. A sticker you've found takes up
    one line, so the new backs start on the screen on a phone, not below it.

27. **EVERY BACK AND TOOL, WEIGHED.** Eleven backs that hardly helped are better (HOOK, TIDE POOL, SELF PORTRAIT, MISFIRE and the rest). CUT-OUT costs 2 to play. HAULER'S KEY, BOBBIN'S
    THREAD and THE OTHER HALF do more; AEGIS SHELL gives 3, not 4; CLIP DASH is rare, so it costs more.

28. **TRYING TO BREAK IT.** 59,482 runs played at random by the rules, and 5,354 taps and keys on the real screens: nothing broke. A short go at it is a test now
    (`tests/fuzz.test.ts`). BOTH SIDES fits a phone.

29. **HOW A RUN ENDS.** The card that did the most stands next to whoever got you (`did`, in fight.ts: what each card's had off them); tap it for both sides.
    And it says how much life they'd left.

30. **THE SCREENS BETWEEN FIGHTS**, poked at random (3,253 taps, two sizes): no errors, but on the very smallest phones MENU slid off the edge once you'd 100
    bolts, and rewards were too wide.

31. **FOUR MORE THINGS THAT HAPPEN** (29): SWAPS (a sticker for a back that helps its front), A WISHING WELL (all your bolts, for life), A PICNIC and RECYCLING (two BLANKS in, a
    rare out). All of them looked at on three sizes of phone; the pictures are smaller on short ones, so the choices fit.

32. **ITS OWN MUSIC, AND MORE MOVEMENT.** One theme, written as code (`scripts/music.mjs`). DOWNTOWN's fights have two sides playing in step: the back has the front's tune
    upside down, and the music turns over as your hand does. New ones for the title, the map and losing too. And: fronts fire bolts and backs throw paper darts, hits knock scraps
    off, whoever's beaten turns over and falls, winning gets confetti, screens turn like pages, and cards drift down behind the title.

33. **ENTRANCES AND WEATHER.** Anybody big drops in under their own name, says HALFWAY (and glows) when they get there, and goes out with a bang. Every place has something in the
    air (`weather`, fx.ts), in fights and on the map: fireflies, balloons, embers, bubbles, rain, blocks falling both ways.

34. **LOOK BEFORE YOU DRAW** (from playtesting). Picking a card out of your deck only turns it over: a mouse does it by pointing, a finger by tapping. A bar along the bottom says
    what's there now and what'd go there instead, and nothing's done till you press its button (`pick`, screens.ts: backs, rubbing out, and events). Pop-ups come up from the bottom
    on a phone, and in the middle anywhere else; the pause menu's got switches, and giving up asks properly.

35. **WHAT YOU'VE JUST GOT.** `gains.ts` compares the run with how it was at the last screen, and acts out the difference: the old back rubbed off and the new one drawn in, cards and tools
    off to the top bar, a card rubbed out, and bolts and life going up and down. Nobody has to wait for it.

36. **MATCHES.** Some fronts and backs go together (`matches.ts`): GUARD and BACK PLATE are SANDWICHED, and both sides are better for it, for as long as they're together. A back that'd
    make one with something of yours says so (and says what with, once you've made it before). Each pays 4 ink the first time. THE BOOK shows one half of the ones you've not found. Two notes,
    and an event (30 now), ODD SOCKS. Everyone in your way has 20% more life, not 11%, to make up for it. For the bot, with nothing bought: ULTRAGUY about 12%, the others about 20%.

37. **WHAT IT'D DO.** Get hold of a card (or a sticker), and everybody's life bar shows what'd come off it, whoever it'd finish has their next move crossed out, and the red number shows what you'd still
    have coming (`forecast.ts`: tried on a copy with the dice thrown four ways, and whatever's down to luck isn't counted). Tap while they're having their turn, and it goes by in half the time or less.
    A match says its name the first time you play it in a fight. On a sideways phone, DECK and MENU were over the top of what's said about a card.

38. **ROOM TO STAND.** On a wide window, the title, DOT'S, the events and the end of a run are scenes: whoever it is stands on the ground on the left, and
    what there is to say and do is on the right. After a fight and at RIVET'S, everything's in panels that line up. THE BOOK has a tab for each part.

39. **POSES.** You brace when your SHIELD goes up (or holds), reel when you're hit, and jump when you've won; and RIVET, PIP and CULL have an attack of their
    own to do, as ULTRAGUY had.

40. **ROOM TO FIGHT.** On a wide window your POWER, piles, stickers and END TURN sit either side of your cards, not in the corners; everybody's bigger; and what's
    said about a card has a strip of its own, so it doesn't cover anybody's life. Four enemies fit across any screen.

41. **FLIPSIDE.** The card game off Dot's table in Ultraguy 3D, on the title, there from the start. Three by three, four numbers a card, turn theirs over. Eleven
    to play, each with their own rules and stakes; 66 cards to find; the TUESDAY CUP. See below.

## Next, roughly in order
42. Two-sided music for the other places, if DOWNTOWN's goes down well.
43. Whatever playtesting turns up (`docs/playtest.md` has what to look for).

## You, in a fight (`public/poses.webp`)

360px each. A row for ULTRAGUY, RIVET, PIP and CULL; a column for standing, attacking, hurt, guarding and winning (`FIGURES`, `POSES`, art.ts). They're
Ultraguy 3D's own models. What poses them is `docs/poses.js`, which goes with a copy of that game's `src/render/cardArt.ts` that can keep the camera
where it was from one pose to the next (`lock`). Then ULTRAGUY's and RIVET's are slid about until their feet are in the same place.

## FLIPSIDE (`src/flipside/`, `src/ui/flipside.ts`, `src/flipside.css`)

The rules, cards, players, Cup and words came across from Ultraguy 3D (`src/game/flipside.ts` and so on there), and none of it touches a run. What's different here:
- Nobody waits on missions. You start with two to play, and one more turns up for everybody you beat (`about`). Rare cards come out by how many you've beaten.
- No machines dropping cards. Your first win over somebody gets you one (`played`), and Dot gives you one every third game you finish (`fromDot`). Played out by a
  careful player, that's about 30 games to beat all eleven; without `fromDot` it was 45, and a careless one got stuck. To make somebody easier: more `slip`.
- The table's plain HTML. Cards go down by tapping, dragging, or the arrow keys and Enter (1 to 5 pick one up).
- It has its own save (`ultraguy-cards.flipside`), and goes along when you carry your game to another browser.

Another card game would go the same way: its rules in a folder of its own, a page in `src/ui/`, and a button on the title.
