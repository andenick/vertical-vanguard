# Blitz playbook and Kaizen report

Blitz is the default pace for Campaign and Endless. Switch to Classic on the title screen or in Stages for the previous timing. The game remembers the choice locally. Both modes use the same gold, Armory, unlocks and stage stars. Pure Puzzle Mode still removes every Armory bonus. A new pace selection takes effect on the next battle.

## The first ten seconds

- Keep a thumb near the bottom of the road and sweep across the incoming front. With Direct Follow, your squad moves toward your touch. Your miniguns fire automatically, and two explosive rounds cover the outer files every 0.84 seconds.
- Leave the red circle when DODGE appears. The shell lands where the circle first appeared. You can use Volley for 1.85 seconds of shielding and double fire. Its active window also doubles the frequency of the paired rockets.
- Pick a side for the opening gates. One side adds 60 gunners. The other grants 35% damage or 28% fire rate. Sweep back across the next column and target the explosive barrels.
- Boss phases introduce two ranks of shield guards. Time a Volley for their arrival or save it for the boss attack.

## Battalion upgrades

Every Blitz campaign stage offers an Arc Plasma Lance crate followed by a Siege Mortar crate. Sweep the firing line over a crate until it breaks.

- The lance hits up to six targets per shot. Its volleys deal 40% more damage than the previous Blitz version.
- Six mortar streams concentrate the next upgrade into two alternating banks. A full salvo deals 80% more damage. The blast radius grows from 2.3 to 3.5 road units.
- Both upgrades fire 25% faster. Duplicate weapons add 35% damage. Shoulder rockets now cover a radius of 2.8 road units.
- Each Armory rank adds five starting soldiers, 16% weapon damage or 12% rate of fire for the corresponding upgrade. Classic retains its own values. The Armory shows the amount you will get before buying.

## Measured iterations

The comparison uses the same fixed-step simulation and steering strategy in both modes. All 118 campaign stages run once per route at recommended rank without upgrades. The steering route chooses a target every 12 ticks (200 ms). The stationary route holds center. Both activate Volley automatically when charged and a boss or at least eight enemies are present. Results describe scripted play.

| Metric | Classic | Blitz |
| --- | ---: | ---: |
| Initial allied soldiers on Stage 1 | 3 | 220 |
| Initial hostiles on Stage 1 | 0 | 195 |
| Stage 1 road speed in world units per second | 5.5 | 9.4 |
| Mean time to first defeat of an enemy | 6.86 s | 0.10 s |
| Mean first-second projectile count | 22.88 | 192.44 |
| Mean stage duration | 44.33 s | 28.07 s |
| Mean kills per run | 86.81 | 1,516.35 |
| Stationary wins | 17 | 0 |

1. **Opening force.** The first pass removed the empty road, but staying centered with automatic Volley still won 116 Blitz stages. We shortened protection, slowed recharge and added aimed artillery. The target locks before impact. New artillery waits through divider locks and boss attacks.
2. **Visibility.** Plasma cleared distant packs before the player could see them. We moved the effective range closer to the squad and varied the advancing front between lines, wedges, pincers and diagonals. The painter prioritizes the nearest threats when its pool fills.
3. **Difficulty.** Ten later stages defeated the slower steering route. Paired rockets cover the edges and the attack range increases gradually with rank. Only Stage 103 still failed. We added a recruit lane before its multiplier. All 118 Blitz stages now clear with 200 ms decisions.
4. **Army size.** The previous Blitz opener drew 44 allies and capped the visible squad at 60. Blitz now starts with 220 soldiers in 20 files. Five soldiers share a firing team. Casualties remove individual soldiers. The first 60 soldiers use articulated 3D models. Up to 300 more march in a single additional batch using an eight-frame animation. Both WebGL and Canvas cap the visible army at 360 allies. Extra soldiers still contribute health and firepower. The steering core picks paired gates, so aim the center of the squad through your choice.
5. **Mobile rendering.** In a 390 × 844 Chromium viewport, the opening scene with 220 allies and 195 enemies used 36 draw calls. A stress scene with 360 allies and an explosion used 41. All 360 position centers fit inside the camera at 320 × 650, 390 × 844 and 412 × 732. On touch devices the renderer lowers shadow and pixel costs when sustained frame time exceeds 25 ms. Recovery requires sustained faster frames. The simulation remains at 60 fixed steps per game second. Nearby explosions share plumes, with at most six fire and smoke pairs and 320 particles.
6. **Regression checks.** Run `npm test`, `npm run build` and `node --check server.js`. The 273 tests include both campaign clear suites, artillery locking, first-second firepower, returning to Classic, the first Endless draft, troop placement, weapon gains, terrain budgets and adaptive quality. The existing `npm run audit:campaign` remains a Classic benchmark.

## Next experiments

| Priority | Test | Proposed decision rule |
| --- | --- | --- |
| 1 | Record first-run clears and the first missed dodge on Stages 1, 19, 103 and 118 with new touch players. | If most new players die before the first gate, increase the warning time before changing enemy health. |
| 2 | Profile crowded combat on a midrange phone for three consecutive runs. | Aim for 95th-percentile frame time under 33 ms. Reduce distant shadows before removing units. |
| 3 | Compare plasma and mortar routes at high ranks with and without Armory upgrades. | Check for a dominant choice and compare timing and casualties while preserving zero-upgrade routes. |
| 4 | Test additional boss escorts and flanking layouts in one chapter at a time. | Keep changes that create a distinct steering decision while preserving legible telegraphs and the full regression suite. |

Mobile browser emulation covers layout and input. Human difficulty and frame rates on physical devices still need measurement.
