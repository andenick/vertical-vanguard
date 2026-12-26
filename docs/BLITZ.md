# Blitz playbook and Kaizen report

Blitz is the default pace for Campaign and Endless. Switch to Classic on the title screen or in Stages for the previous timing. The game remembers the choice locally. Both modes use the same gold, Armory, unlocks and stage stars. Pure Puzzle Mode still removes every Armory bonus. A new pace selection takes effect on the next battle.

## The first ten seconds

- Keep a thumb near the bottom of the road and sweep across the incoming front. With Direct Follow, your squad moves toward your touch. Your miniguns fire automatically, and two explosive rounds cover the outer files every 0.84 seconds.
- Leave the red circle when DODGE appears. The shell lands where the circle first appeared. You can use Volley for 1.85 seconds of shielding and double fire. Its active window also doubles the frequency of the paired rockets.
- Pick a side for the opening gates. One side adds 75 gunners. The other grants 35% damage or 28% fire rate. Sweep back across the next column and target the explosive barrels.
- Use the Guards meter below the enemy bar. Every 20 shield guards defeated rallies 10 recruits. Steer through the +65 reinforcement gates and shoot red gates to turn them into gains of up to 100 soldiers.
- Infantry stops at your actual front rank. Enemies on the flanks close sideways and line up to strike every 0.95 seconds. Move the firing line over attackers to clear them. Volley blocks their hits while active.
- Boss phases introduce two ranks of shield guards. Time a Volley for their arrival or save it for the boss attack.

## Battalion upgrades

Every Blitz campaign stage offers an Arc Plasma Lance crate followed by a Siege Mortar crate. Sweep the firing line over a crate until it breaks, or collect the weapon by steering into its lane.

- The lance hits up to six targets per shot. Its volleys deal 40% more damage than the base weapon.
- Six mortar streams concentrate the next upgrade into two alternating banks. A full salvo deals 80% more damage. The blast radius grows from 2.3 to 3.5 road units.
- Both upgrades fire 25% faster. Duplicate weapons add 35% damage. Shoulder rockets now cover a radius of 2.8 road units.
- Each Armory rank adds five starting soldiers, 16% weapon damage or 12% rate of fire for the corresponding upgrade. Classic retains its own values. The Armory shows the amount you will get before buying.

## Measured iterations

The two Blitz builds ran the same 118 campaign stages at recommended rank without upgrades. The steering strategy chooses a target every 12 ticks (200 ms). The stationary strategy holds center. Both activate Volley when charged and a boss or at least eight enemies are present.

| Metric | Battalions | March |
| --- | ---: | ---: |
| Initial allied soldiers | 220 | 220 |
| Initial hostiles | 195 | 306 |
| Stage 1 road speed in world units per second | 9.4 | 5.55 |
| Mean time to first kill | 0.10 s | 0.11 s |
| Mean stage duration | 28.07 s | 43.27 s |
| Mean kills per run | 1,516.35 | 3,029.74 |
| Campaign wins with steering | 118 | 118 |
| Stationary wins | 0 | 0 |

1. **Pressure.** Slower movement gave the guns enough time to clear most enemies before they could strike. Staggering extra rows of shield guards brought the fighting back to the front rank. In the March build, enemies spent an average of 9.35 seconds per stage in melee range and attempted 21.39 strikes. The counts include strikes blocked by Volley.
2. **Recruitment.** Extra reinforcement lanes, shield guard rewards and the rescue group on Stage 106 keep the army growing through late encounters. Weapons can also be collected on contact when incoming infantry intercepts the bullets.
3. **Formation.** Five allies share a firing team. Casualties remove individual soldiers. The first 60 soldiers use articulated models and another 480 use an eight-frame march animation in one batch. Extra soldiers still contribute health and firepower. Enemies fill 17 files at the leading edge of the formation. The closest 220 use detailed models and the next 260 use lightweight geometry.
4. **Mobile checks.** All 540 allied positions fit on screen in 320 × 650, 390 × 844 and 412 × 732 Chromium viewports. At 390 × 844 the opening had 306 enemies and 220 allies in 38 draw calls. The adaptive renderer adjusts shadows and resolution without changing fixed-step combat. A separate automated run with one steering decision every 500 ms cleared 18 sampled stages and the first Endless wave.
5. **Regression checks.** Run `npm test`, `npm run build` and `node --check server.js`. The 279 tests cover both campaign routes, the first Endless draft, melee timing, flank pursuit, recruitment, shield protection, formation placement, weapon upgrades and adaptive quality. The existing `npm run audit:campaign` remains a Classic benchmark.

## Next experiments

| Priority | Test | Proposed decision rule |
| --- | --- | --- |
| 1 | Record first-run clears and the first missed dodge on Stages 1, 19, 103 and 118 with new touch players. | If most new players die before the first gate, increase the warning time before changing enemy health. |
| 2 | Profile crowded combat on a midrange phone for three consecutive runs. | Aim for 95th-percentile frame time under 33 ms. Reduce distant shadows before removing units. |
| 3 | Compare plasma and mortar routes at high ranks with and without Armory upgrades. | Check for a dominant choice and compare timing and casualties while preserving zero-upgrade routes. |
| 4 | Test additional boss escorts and flanking layouts in one chapter at a time. | Keep changes that create a distinct steering decision while preserving legible telegraphs and the full regression suite. |

Mobile browser emulation covers layout and input. Human difficulty and frame rates on physical devices still need measurement.
