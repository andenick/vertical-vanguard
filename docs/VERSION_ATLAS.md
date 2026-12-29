# Vertical Vanguard version atlas

**Baseline for the next 100 rounds** · [March gameplay](https://github.com/andenick/vertical-vanguard/commit/e44558e2f000a4f3e15e8b3841ebc7df440ce2ce) and [its handoff](https://github.com/andenick/vertical-vanguard/commit/2e5aac51c77927ce6b9de66869f2d44dec121727). The most consequential change was to give the player more time to grow an army while keeping the first kill almost immediate. March roughly doubled the kills of Battalions without making the road faster. Its next challenge is making growth visible once the screen is full.

## What counts as a version

At the audit, GitHub listed [eight commits on main](https://github.com/andenick/vertical-vanguard/commits/main/), [three branches](https://github.com/andenick/vertical-vanguard/branches/all), [no release entries](https://github.com/andenick/vertical-vanguard/releases) and [no tags](https://github.com/andenick/vertical-vanguard/tags). The package still says 1.0.0. The names below identify builds and changes by commit. The scope is this project's reachable GitHub history and retained builds. The historical [reference games](RESEARCH_AND_GAME_DESIGN.md) are separate titles. *Total Vanguard* was this project's working name before V1, per [the original handoff](../HANDOFF.md).

| Build or change | Player experience | Reuse in the next round |
| --- | --- | --- |
| [V1 · 02018ed](https://github.com/andenick/vertical-vanguard/commit/02018ed75f6a36eb516edddef9ff6e08df2589c2) | 18 stages, three landscapes, six weapons, four bosses, Endless drafts, Armory and Pure Puzzle. The first campaign squad has three riflemen. | Use Classic Stage 1 to check whether a new player can still see how to flip a gate. Preserve locked targets for all four boss families. |
| [P0 · e098aa5](https://github.com/andenick/vertical-vanguard/commit/e098aa5761a09556a086ee4b25db851c1d319873) | Continuous portrait camera sizing, inset badge, visible weapon swaps, recoil, arcing attacks, gate shatter, phase markers and a Stage 18 fortress. | Test the outer lanes with recoil and a boss present. Look for obscured rewards as well as clipped models. |
| [Thirteen Frontiers · 53774a9](https://github.com/andenick/vertical-vanguard/commit/53774a9aed77875d5ada6b344ce2b0dbdde1ac27) | 100 additional encounters, ten specialist pairs, 24 hostile types overall, field guide, 24 ranks, richer scenery and migration past Stage 18. | Use Chapter IV to check the first unfamiliar pair. Keep individual specialist counters legible in mixed packs. |
| [Input correction · 9f81674](https://github.com/andenick/vertical-vanguard/commit/9f816747366fb643c6fe1b736f47c4dd9b96d9d5) | Escape leaves Pause open. Losing focus releases held controls. | Exercise blur during a drag, then resume with a fresh touch. |
| Mobile · site snapshot `7584efc` | First retained site build after the input correction. It added Direct Follow by default on coarse pointers, larger control selection and Canvas fallback when WebGL 2 is unavailable. | Repeat touch checks on both rendering paths. The GitHub source incorporates these changes in the following Blitz commit. |
| [Original Blitz · c1fe50e](https://github.com/andenick/vertical-vanguard/commit/c1fe50ed175270c536e874fbfd48cb54629c5aed) | 44 minigunners face 195 enemies. Rockets, artillery, an opening +16 choice and a compact HUD make the first seconds busy. Stage 1 road speed is 9.4 units/s. | Retain the immediacy of the opening shot. Time from spawn to meaningful choice matters separately. |
| [Battalions · 367492e](https://github.com/andenick/vertical-vanguard/commit/367492ead57c4e9e0597b33bbbdf81ad9a232841) | 220 versus 195 at the start, a +60 gate, five soldiers per firing team and up to 360 visible allies. Plasma and mortar drops on every campaign stage, larger effects and adaptive detail. | Compare like units. A fivefold increase in bodies changed the meaning of a casualty. |
| [Blitz March · e44558e](https://github.com/andenick/vertical-vanguard/commit/e44558e2f000a4f3e15e8b3841ebc7df440ce2ce) | 220 versus 306. Road speed 5.55–6.10. Infantry queues in 17 files and swings again every 0.95 s. +75 opening choice, +65 reinforcements, 10 recruits per 20 defeated guards and weapon collection on contact. | Preserve repeated melee at the moving front. Test Stages 85, 94 and 106 for scarcity and Stage 18 for surplus. |
| [March handoff · 2e5aac5](https://github.com/andenick/vertical-vanguard/commit/2e5aac51c77927ce6b9de66869f2d44dec121727) | Documentation only. GitHub later fast-forwarded `main` to this same point as `astra/long-campaign`. | Use this revision to reproduce the 279-test baseline. The statement in [the closeout](MARCH_HANDOFF.md) that main still had V1 predates that promotion. |

**Separate experiment.** [Kaizen · 2f44773](https://github.com/andenick/vertical-vanguard/commit/2f44773b867d025073623e7163a82798f04d92d4) branches from V1 and adds one unique commit. Its report records 34 tests and a build. It disabled locked stage buttons and added six camera test sizes with edge steering, shake and boss pull. March independently includes the lock in [Stage Select](../src/ui/StageSelectModal.tsx) and continuous framing in [the scene](../src/render/scene.ts). Adapt those test cases to the new badge and formation positions. The old camera and stage picker predate the expansion.

**Build cross-check.** Each retained source ZIP matched the corresponding Git tree by path and file bytes after stripping the outer folder. P0 had 50 files, Frontiers 59, Blitz 65, Battalions 69 and March 71. The separate site revisions `832288f`, `b8dfe3a` and `797ce0f` matched all application source files in Blitz, Battalions and March respectively. The earlier Mobile snapshot has six application-file differences from the input correction. The archive also has standalone Mobile, Blitz, Battalions and March HTML players. The local launcher bundles that same March HTML. Hosting and local packaging do not define extra campaign modes.

## Which game is being measured?

| Choice | Effect at the March baseline |
| --- | --- |
| Campaign × Classic | 118 stages. Stage 1 starts at rifle tier. The front troop pool draws up to 60. Classic uses its original collisions and 3.2 s Overdrive. |
| Campaign × Blitz | The default. Each stage adds a dense march to the authored objectives. Five bodies share firepower. Volley shields for 1.85 s. Detailed and reserve pools can show 540 friendly and 480 enemy bodies. The simulation can exceed either count. |
| Endless × either pace | The army continues across boss fights. Choose one of three cards from an eight-perk pool. Waves introduce specialist pairs. Blitz uses wave-based ranks, capped at 24. First-draft coverage establishes only the start of an Endless run. |
| Pure Puzzle × either campaign pace | Enables locked stages, strips Armory bonuses and still permits stars, gold and new unlocks. Use a separate browser profile for destructive tests. Endless starts with its own rules. |
| Campaign curve or selected rank | The curve uses the stage number divided by five, rounded up, capped at 24. Manual rank overrides it. The 118 stages and 24 settings give 2,832 stage/rank pairs **per pace**. Recommended-rank clears cover one rank per stage. |
| Armory, controls and rendering | Six upgrades with five ranks each. Gold, progress and control preference share a local save. Pace uses a separate key. Direct Follow and Relative Drag are inputs. WebGL and Canvas present the same fixed-step simulation. |

Sources · [Game loop](../src/App.tsx) · [Rank scaling](../src/sim/difficulty.ts) · [Armory](../src/sim/armory.ts) · [March encounter](../src/sim/blitz.ts) · [Front line](../src/sim/frontline.ts) · [Combat and scoring](../src/sim/engine.ts) · [Endless](../src/sim/endless.ts) · [Formation tests](../tests/battalion.test.ts).

## How the experience changed

Recomputed from the archived `Campaign-and-Endless-results.csv` (971 rows). Select `scenario = Campaign` and separate each edition's 118 steering runs at 12 ticks per decision from its 118 stationary controls at 0. This excludes nine Endless rows and 18 slower March samples. Classic is the expanded Classic ruleset in these records. All four strategies with steering won 118 stages at recommended rank without upgrades. Both steering and stationary controls use automatic Volley when charged with a boss or at least eight enemies present.

| Edition | Mean first kill | Mean clear | Mean kills | Stationary wins | Median peak allies | Runs over that build's allied display limit |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Classic | 6.86 s | 44.33 s | 86.81 | 17 | 57 | 53 of 118 over 60 |
| Original Blitz | 0.10 s | 30.80 s | 1,508.31 | 0 | 149 | 118 of 118 over 60 |
| Battalions | 0.10 s | 28.07 s | 1,516.35 | 0 | 505 | 115 of 118 over 360 |
| March | 0.11 s | 43.27 s | 3,029.74 | 0 | 806.5 | 115 of 118 over 540 |

The change in unit scale at Battalions makes raw soldier counts a poor comparison of offensive strength. The median also matters. A single Classic Stage 14 route peaked at 10,354 allies. Earlier [Classic expansion measurements](KAIZEN.md) cover Stages 19–118 only.

### What a fresh replay exposed

A fresh replay ran all 118 March stages with the [Blitz test loop](../tests/blitz.test.ts) and [steering policy](../tests/strategy.ts). Every clear matched the archived kill count, survivors and elapsed time rounded to 0.01 s. These are precise automated routes. Touch players may experience a very different difficulty curve.

1. **Army growth is often invisible.** The simulation spent 2,451.55 of 5,105.90 seconds (48.0%) above 540 soldiers. Among the 115 runs that exceeded the limit, the median first crossing was 20.85 s. Only Stages 85, 94 and 106 stayed below it. Stage 18 reached 2,231. Test an inexpensive visual cue for additional recruits and confirm that players notice growth after the front fills. Compare the same gate with and without the cue on both render paths.
2. **Gold outlasts the shop.** All 30 ranks together cost 9,600 gold. The unspent total rose from 8,819 after Stage 13 to 9,704 after Stage 14 and 164,415 after Stage 118. This route used no purchases, retries or grinding. Test optional cosmetic rewards or alternative play styles. Preserve the ability to win without upgrades.
3. **A precise route leaves little mastery headroom.** The bot earned three stars on 116 stages. Stages 13 and 106 yielded two. Before increasing difficulty, compare human touch results and a second route. Try optional goals around rescues, dodges or holding the line without changing normal unlocks.

To reproduce the extra metrics, start a fresh Pure Blitz simulation per stage with default Armory. Follow the campaign loop in `tests/blitz.test.ts`. After each fixed step, add one to a counter when `sim.soldiers > 540` and record the first crossing time once per run. Divide aggregate ticks by 60. On victory, total `sim.goldEarned`, tally `sim.stars`, and compare the total with the sum of `UPGRADE_COSTS` times the length of `ARMORY_UPGRADE_DEFS`. Keep the same ordering and steering interval. Record player enjoyment and physical phone performance separately.
