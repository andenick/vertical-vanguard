# The Thirteen Frontiers

## Play and compare

Choose **Stages → Explore new stages → 19**. This enables Pure Puzzle Mode and bypasses the campaign lock. The field guide lists all 24 hostile units and marks the ones that appear in the selected chapter. Recruits and the four boss families are counted separately. A clear still awards gold, records stars and advances the highest unlocked stage. Existing saves with stars on Stage 18 open Stage 19.

Use **Campaign curve** for the calibrated progression. When comparing two routes, hold the stage and rank constant. The selector offers 24 absolute ranks and stays in effect for retries and subsequent stages until changed or reloaded. For a late-stage practice run, choose a lower rank. For a harder opening, choose a higher rank.

## What changes as you advance

The first 18 authored stages lead into 100 repeatable encounters. Each new chapter combines ten mission sequences with its own pair of specialists, veteran formations, weapon drops, lane assignments, hazard timing and boss rotation. Difficulty rises across the campaign, with easier stages between peaks. Stage layouts are deterministic. The layout test compares the sequence of troop types, gate operations, divider positions in the sequence and barrel rewards, ignoring numbers and names.

| Stages | Chapter | New pair | Practice |
| --- | --- | --- | --- |
| 19–28 | Copper March | Duelist, Pikeman | Track sidesteps, then change lanes before the charge. |
| 29–38 | Briar Hollow | Slinger, Field surgeon | Destroy healers while dodging stones. |
| 39–48 | Saltwatch | Iron brute, Powder sapper | Detonate the sapper inside a heavy formation. |
| 49–58 | High Bastion | Outrider, Black knight | Reverse direction after the predicted shot locks. |
| 59–68 | Duskwood | War drummer, Arbalist | Break the rally and steer into gaps between paired impacts. |
| 69–78 | Storm Crossing | Berserker, Ward keeper | Clear the protection aura before wounding the front line. |
| 79–88 | Ember District | Mist lancer, Alchemist | Hold a flank until the blast is marked. |
| 89–98 | Frostpine | Night knife, Bone caller | Save a volley for runners released on death. |
| 99–108 | Blackwater | Sentinel, Fire adept | Read paired and three-way impacts together. |
| 109–118 | Crownfall | Ash reaver, High marshal | Avoid charge drain and dodge the marshal's predicted blast. |

Endless keeps its opening wave and perk draft. Waves 2–11 introduce the ten specialist pairs. Each later ten-wave cycle changes partners. Boss reinforcements in the expanded campaign appear at phase changes on chapter finales and throughout the campaign from Saltwatch onward.

### Tuning rules

- Recommended rank is the stage number divided by five and rounded up, capped at 24. The first 18 stages use their original event data on the campaign curve.
- For a chosen rank difference of Δ, enemy and boss health scale by 1.038^Δ, pace by 1.009^Δ, pack count by 1.013^Δ, attack damage by 1.019^Δ and stage gold by 1.021^Δ. Counts and rewards are rounded. Recruits and supply barrels keep their values.
- Support troops affect allies within four world units. Healing is capped at 15% of maximum health per second. Wards reduce incoming damage by 38% and rally increases speed by 24%. Repeated sources of one effect cannot multiply it, while different effects can combine.
- The graphics pass uses locally generated stone relief, timbered cottages, clustered trees, snow, seasonal lighting, articulated enemy steps and seven equipment silhouettes. The palette changes by chapter. The main three terrain types and four boss families remain shared.

## Improvement record

| Pass | Finding | Decision and check |
| --- | --- | --- |
| Baseline | Save loading still capped progress at 18. | Migrate a completed Stage 18, preserve later progress, clamp corrupt upper bounds and retain the original 28 tests. |
| Roster | Stronger numbers alone did little to change steering. | Add movement patterns, support effects, delayed spreads and phase escorts. Test stacking, neutral immunity and encounter coverage. |
| Economy | Shootable gates produced squads above 4,000 on a winning route. | Cap converted gate rewards in the expansion and stop accepting shots at the cap. The highest squad on either tested steering route is now 139. |
| Fairness | After the cap and route changes, trials exposed losses on Stages 66, 86 and 106. | Add recruit opportunities before the demanding formations. Repeat with less frequent steering decisions. |
| Readability | Some veterans could appear before their chapter. | Limit the veteran pool, name the featured enemy in the opening tip and mark local threats in the guide. Check all 100 sequences. |
| Presentation | The compact player must keep both edges of the road and the menu reachable. | Check narrow and wide sizes, portrait and landscape fullscreen, denied fullscreen fallback, chapter navigation and both render paths. |

## Reproduce the measurements

Run from the repository root after installing dependencies.

```sh
npm test
npm run audit:campaign
npm run build
node --check server.js
```

The test suite covers 118 zero-upgrade campaign clears on the recommended curve plus 17 other checks. The separate audit runs three deterministic strategies on each new stage. Fast steering chooses a target every simulation tick, slower steering every 12 ticks (200 ms), and the control route stays centered. All three activate Overdrive under the same conditions. Peak squad uses both steering routes. Mean boss time is measured from the scheduled boss arrival to victory on the fast route.

| Chapter | Fast wins | Slower wins | Center wins | Peak squad | Mean boss seconds |
| --- | ---: | ---: | ---: | ---: | ---: |
| Copper March | 10 | 10 | 2 | 79 | 10.4 |
| Briar Hollow | 10 | 10 | 2 | 82 | 9.1 |
| Saltwatch | 10 | 10 | 1 | 81 | 12.7 |
| High Bastion | 10 | 10 | 0 | 87 | 13.9 |
| Duskwood | 10 | 10 | 1 | 115 | 13.8 |
| Storm Crossing | 10 | 10 | 0 | 98 | 15.1 |
| Ember District | 10 | 10 | 0 | 95 | 16.7 |
| Frostpine | 10 | 10 | 0 | 139 | 15.1 |
| Blackwater | 10 | 10 | 0 | 103 | 18.7 |
| Crownfall | 10 | 10 | 0 | 111 | 18.1 |

These results establish viable routes at recommended ranks. The solver has precise world coordinates. Human difficulty, frame rates on physical phones and solvability of all 2,832 manual stage/rank combinations remain unverified.

## Next Kaizen cycles

Treat each row as a separate experiment. Save the baseline, change one variable, rerun both commands above for game balance, then compare the same stage, route, rank and device. Keep a change only if it meets the proposed target and the existing regression checks remain green.

| Priority | Experiment | Measurement and proposed acceptance target |
| --- | --- | --- |
| 1 | Playtest the first, fifth and final mission of each chapter on touch devices. | Record attempts, first loss and missed gate. If a midpoint takes more attempts than its finale for most players, adjust one wave or tell and replay it. |
| 2 | Test recognition of healers, warders, drummers and gunners in crowded frames. | Ten blinded screenshots per role at 360 px. Aim for at least eight correct identifications per role. Change silhouette before increasing text. |
| 3 | Audit selected-rank extremes and Armory effects. | Run 118 × 24 combinations at zero and maximum upgrades. Record wins, time and casualties. Flag unexpected difficulty inversions and levels where all routes fail. |
| 4 | Profile Frostpine and the Stage 118 siege on real hardware. | Compare 95th-percentile frame time over three runs. Aim for 16.7 ms on desktop and 33.3 ms on midrange phones. Reduce distant foliage first if needed. |
| 5 | Test alternate victory routes and new boss patterns. | Compare a fire-rate route and a squad-size route at equal rank. Preserve at least one viable zero-upgrade route on every recommended stage and fixed attack telegraphs. |
