# Blitz playbook and Kaizen report

Blitz is the default pace for Campaign and Endless. Switch to Classic on the title screen or in Stages for the previous timing. The game remembers the choice locally. Both modes use the same gold, Armory, unlocks and stage stars. Pure Puzzle Mode still removes every Armory bonus. A new pace selection takes effect on the next battle.

## The first ten seconds

- Keep a thumb near the bottom of the road and sweep across the incoming front. With Direct Follow, your squad moves toward your touch. Your miniguns fire automatically, and two explosive rounds cover the outer files every 0.84 seconds.
- Leave the red circle when DODGE appears. The shell lands where the circle first appeared. You can use Volley for 1.85 seconds of shielding and double fire. Its active window also doubles the frequency of the paired rockets.
- Pick a side for the opening gates. One side adds 16 gunners. The other grants 35% damage or 28% fire rate. Sweep back across the next column and target the explosive barrels.
- Boss phases introduce two ranks of shield guards. Time a Volley for their arrival or save it for the boss attack.

## Measured iterations

The comparison uses the same fixed-step simulation and steering strategy in both modes. All 118 campaign stages run once per route at recommended rank without upgrades. The steering route chooses a target every 12 ticks (200 ms). The stationary route holds center. Both activate Volley automatically when charged and a boss or at least eight enemies are present. Results describe scripted play.

| Metric | Classic | Blitz |
| --- | ---: | ---: |
| Initial allied soldiers on Stage 1 | 3 | 44 |
| Initial hostiles on Stage 1 | 0 | 195 |
| Stage 1 road speed in world units per second | 5.5 | 9.4 |
| Mean time to first defeat of an enemy | 6.86 s | 0.10 s |
| Mean first-second projectile count | 22.88 | 185.39 |
| Mean stage duration | 44.33 s | 30.80 s |
| Mean kills per run | 86.81 | 1,508.31 |
| Stationary wins | 17 | 0 |

1. **Opening force.** The first pass removed the empty road, but staying centered with automatic Volley still won 116 Blitz stages. We shortened protection, slowed recharge and added aimed artillery. The target locks before impact. New artillery waits through divider locks and boss attacks.
2. **Visibility.** Plasma cleared distant packs before the player could see them. We moved the effective range closer to the squad and varied the advancing front between lines, wedges, pincers and diagonals. The painter prioritizes the nearest threats when its pool fills.
3. **Difficulty.** Ten later stages defeated the slower steering route. Paired rockets cover the edges and the attack range increases gradually with rank. Only Stage 103 still failed. We added a recruit lane before its multiplier. All 118 Blitz stages now clear with 200 ms decisions.
4. **Performance and controls.** The renderer shares indexed vertices, batches models, bounds impact effects, and caps mobile rendering resolution at 1.5 times CSS dimensions. The opening shows 44 allied and 195 hostile models. Later armies can exceed the render limits of 60 allies and 220 enemies. Promoted allies represent larger forces. The total count drives combat. The Canvas fallback uses the same simulation.
5. **Regression checks.** Run `npm test`, `npm run build` and `node --check server.js`. The 260 tests include both campaign clear suites, artillery locking, first-second firepower, returning to Classic, and the first Endless draft in each mode. The existing `npm run audit:campaign` remains a Classic benchmark.

## Next experiments

| Priority | Test | Proposed decision rule |
| --- | --- | --- |
| 1 | Record first-run clears and the first missed dodge on Stages 1, 19, 103 and 118 with new touch players. | If most new players die before the first gate, increase the warning time before changing enemy health. |
| 2 | Profile crowded combat on a midrange phone for three consecutive runs. | Aim for 95th-percentile frame time under 33 ms. Reduce distant shadows before removing units. |
| 3 | Compare plasma and mortar routes at high ranks with and without Armory upgrades. | Check for a dominant choice and compare timing and casualties while preserving zero-upgrade routes. |
| 4 | Test additional boss escorts and flanking layouts in one chapter at a time. | Keep changes that create a distinct steering decision while preserving legible telegraphs and the full regression suite. |

Mobile browser emulation covers layout and input. Human difficulty and frame rates on physical devices still need measurement.
