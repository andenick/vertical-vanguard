# Vertical Vanguard | Blitz March handoff

**Resume on [astra/long-campaign](https://github.com/andenick/vertical-vanguard/tree/astra/long-campaign).** The released gameplay revision is [e44558e](https://github.com/andenick/vertical-vanguard/commit/e44558e2f000a4f3e15e8b3841ebc7df440ce2ce). This handoff was added afterward without changing the game. The release is a portrait-first browser game with a private hosted build and a local edition. The repository's main branch was still on the initial release at closeout.

## What the player wants

The first screen of a battle should already feel busy. The player wants to command a visible army, steer it with a thumb, collect recruits and break through columns of enemies. Keep the guns firing immediately. Give the player time to see a gate, pick a lane and build a force. The desired source of difficulty is the number of soldiers pressing against the front rank. A faster road shortened the time to make those decisions. A counter alone also failed to convey the scale of the army.

The latest direction supersedes the early request to keep increasing speed. Preserve the slower march, rapid weapons, dense formations and repeated contact. Keep Classic available. For a future balance change, compare the same stage, rank, mode, upgrades and steering interval before and after. Change one input at a time where possible.

## Start or recover the project

The following commands use the branch with the expanded campaign. A clone of the default branch alone will give the wrong baseline.

```sh
git clone --branch astra/long-campaign https://github.com/andenick/vertical-vanguard.git
cd vertical-vanguard
git status --short --branch
bun install --frozen-lockfile
npm test
npm run build
node --check server.js
git diff --check
npm start
```

Use the Node server at http://localhost:8080 on the machine that runs it. The development command is `npm run dev`. The server serves `dist/`, so rebuild after changes. The project uses React, TypeScript, Three.js, Vite and Vitest. The closeout used Node 24.22.3, npm 11.19.1 and an existing dependency installation. Bun 1.5.0 was available. Keep the lockfile with the source.

A phone's localhost refers to that phone. Use the existing private production link for mobile play. An earlier temporary preview returned a 404. Reopening the private deployment resolved access. The hosted site and GitHub repo have distinct histories. A source push alone does not publish the game. Preserve the existing private access when replacing its static build.

**Read in order.** Start with [AGENTS.md](../AGENTS.md), [HANDOFF.md](../HANDOFF.md) and [Architecture and math](ARCHITECTURE_AND_MATH.md). They record the original constraints and the 18-stage baseline. Read this file and [Blitz](BLITZ.md) for the current rules. [Kaizen](KAIZEN.md) covers the expansion and Classic audit. [Research and game design](RESEARCH_AND_GAME_DESIGN.md) preserves historical design sources. Treat old prompts, benchmark counts and proposed work as dated context. Check the current code before repeating a task.

## Release history and lessons

| Revision | Change | What to keep |
| --- | --- | --- |
| 02018ed | Initial 18 stages and 28 tests | Pure fixed-step simulation, swept collisions, exclusive gate choices, locked boss attacks and instant progression. |
| e098aa5 | P0 presentation and mobile polish | Horizontal camera coverage, clamped badges, weapon models and recoil, arcing attacks, shattered gates, phase markers, title framing and split vendor bundles. |
| 53774a9 | 100 additional stages, 24 hostile types and 24 ranks | Vary lane orders and enemy behaviors. Carry old saves past Stage 18. Cap shootable gate rewards to prevent runaway scaling. |
| 9f81674 | Keyboard and focus fixes | Escape should leave an opened pause dialog visible. Clear held input on focus loss. |
| c1fe50e | Blitz, automatic miniguns, paired rockets and artillery | Immediate contact was useful. The fast road and frequent artillery left little time to choose lanes. |
| 367492e | Larger visible army, improved uniforms, fire, smoke and weapons | The old display stopped at 60 allies. Detailed front ranks and inexpensive animated reserves made individual soldiers visible at scale. |
| e44558e | March, guard rewards and sustained melee | Slower advance, more enemies, repeated swings at the visible front, extra recruitment and readable warning times. |

## Play and progression

- Select Blitz and Direct Follow. Press on the road and move toward a lane. Relative Drag starts from the squad's current location. A/D or the arrow keys steer, Space activates Volley and Escape pauses. Endless offers three perk choices after its boss.
- A fresh Blitz force fields 220 allies against 306 enemies in 18 ranks of 17. The first gate offers 75 soldiers or a damage or fire-rate boost. Alternate reinforcement gates add 65. Converted gates can yield up to 100. Every 20 defeated shield guards adds 10 allies. The Guards meter tracks the next group.
- Arc Plasma Lance pierces up to six targets before extra perks. Siege Mortar uses two banks of three streams with a 3.5-unit blast radius. Both advanced tiers fire 25% faster than their earlier Blitz versions. A duplicate weapon adds 35% damage. Steering into the weapon lane also collects a crate if the crowd blocked gunfire.
- Shoulder rockets fire every 0.84 seconds. Volley shields for 1.85 seconds and doubles firing and rocket cadence. Artillery locks before impact. Move after it marks the lane. Enemy contact continues during shielding, so use the protected interval to clear the front.
- There are 118 stages in 13 chapters, 24 hostile types, four boss families, six weapons and 24 selectable difficulty ranks. The first 18 stages are authored. Ten further chapters use deterministic mission sequences. Recommended rank is the ceiling of stage ID divided by five, capped at 24.
- Stages → Explore new stages opens Stage 19 through Pure Puzzle Mode. This bypasses Armory bonuses and allows practice on locked stages. A clear can still award gold, stars and progression. Use a separate browser profile for destructive save testing.
- Progress is local to a browser profile and origin. Preserve `v1_vertical_vanguard_save` and `vanguard-pace`. The first stores the campaign, gold, upgrades, control choice and related settings. The second selects pace. Changing hosts or clearing site storage can hide prior progress. A complete Stage 18 save should unlock 19. No account-based save transfer was implemented.

## Engineering decisions that matter

**Simulation.** Keep browser code outside `src/sim/`. The core advances at 60 fixed steps per game second. Frame quality uses measured frame time separately. `src/sim/engine.ts` owns actions, damage, events, stage resets, Endless and progression. Keep paired-gate sibling consumption atomic, clamp steering around active dividers and preserve swept bullet collision. Boss hazard zones lock at telegraph start. A change of lane must preserve that target and the attack clock.

**March and pressure.** `src/sim/blitz.ts` transforms the authored encounter. Road speed now ranges from 5.55 to 6.10 units per second. Initial enemies march at 4.15 to 4.55. Specialist surges and rally effects share a 6.2 cap. Boss approach uses 7.8. Campaign timestamps use 1.14 times the authored spacing. The first artillery clock is 4.2 seconds, followed by intervals of about 6.8–7.6 seconds when the lane is eligible. Stage 103 and Stage 106 include extra rescue groups.

**Contact.** The old test near the player's center let flankers pass and removed a fighter on the first hit. `src/sim/frontline.ts` shares the formation's leading offset with `src/sim/formation.ts`. It places contact 0.55 units ahead of that edge, assigns nearby enemies to 17 files and holds later rows back. The first strike takes roughly 0.32–0.46 seconds. Subsequent strikes repeat every 0.95 seconds. Moving away breaks contact and the enemy pursues. Recheck the line after changes to troop count. Neutral recruits still use pickup behavior. Classic has its own collision rules.

**Scaling.** Five Blitz soldiers share one firing team. Individual losses still reduce the displayed squad. Effective strength grows logarithmically past 40 teams. The steering core remains narrower than the displayed formation. Flanks fold in near a parapet or divider. The first 60 allies are detailed 3D soldiers and up to 480 more use an eight-frame marching sheet. The nearest 220 hostiles have articulated models and up to 260 more use two lightweight batches. Extra bodies still count in combat. A 540-unit rendering cap is distinct from the total squad shown in the HUD.

**Rendering and sound.** `src/render/scene.ts` orchestrates WebGL. `portable.ts` handles Canvas fallback. `legion.ts`, `squad.ts` and `battalion.ts` manage troops. Visible tracer tails start at the front rank. Alternating muzzle flashes and small impact sparks help separate friendly and hostile units. Keep the projectile pool at 360 and the particle pool at 320. Coalesce nearby blasts into at most six fire and smoke pairs. Procedural geometry, canvas textures and rate-limited Web Audio avoid runtime downloads. Unlock sound on interaction.

**Mobile.** A narrow screen needs coverage of both road edges, visible gate labels and room for a thumb. The camera maintains at least 30.5 degrees horizontally. Show the rear count badge when room allows. The HUD provides the number on shorter screens. The touch renderer starts at a pixel ratio of at most 1.5. Sustained slow frames reduce shadows and resolution, first toward 1.25 and then 1. Recovery requires sustained faster frames. Keep the pause, background-tab and cooldown guards. Reduce distant detail before cutting troop visibility.

## Evidence and limits

The final check passed 279 tests in nine files, TypeScript and the production build, Node syntax validation and whitespace checks. The closeout build matched the hosted static files byte for byte. A simulated player using no upgrades at recommended rank and choosing a target every 12 ticks cleared all 118 Blitz stages. Holding center with the same automatic Volley rule cleared zero. Classic also cleared all 118 under its own test strategy.

| Campaign metric | Battalions | March |
| --- | ---: | ---: |
| Mean stage duration | 28.07 s | 43.27 s |
| Mean kills per run | 1,516.35 | 3,029.74 |
| Time to first kill | 0.10 s | 0.11 s |
| Opening enemies | 195 | 306 |
| Maximum visible allies | 360 | 540 |

Exclude the first Endless wave, identified as stage zero, from campaign means. March averaged 9.35 seconds with at least one engaged attacker and 21.39 attempted strikes per stage. The first slower build let weapons clear incoming packs too early. Extra shield ranks restored contact. An intermediate build lost stages 70, 85, 106 and 109. Guard recruits helped, but columns still blocked weapon pickups on 106 and 109. Contact pickup, lane placement and rescue opportunities restored viable routes. An independent 500 ms steering sample cleared 18 selected campaign stages and the first Endless wave.

The mobile-size browser checks covered WebGL and fallback rendering, control changes, pause, retry, stage selection, touch steering and Endless. The 540-position formation fit the camera at 320 × 650, 390 × 844 and 412 × 732. The capacity scene used a forced count. Those checks establish layout and functionality. Hardware frame rates, human completion rates and all 2,832 stage/rank pairs remain unverified. The solver uses exact coordinates and automatic Volley. Its wins establish one viable route.

## Next session

1. Play stages 1, 19, 70, 85, 103, 106, 109 and 118 on a physical phone. Record whether the first loss comes from a crowd, artillery, a missed pickup or an obscured gate. Try an ordinary run without automatic Volley.
2. Profile three crowded runs on the same phone. Measure 95th-percentile frame time, heat, resolution changes and whether phone controls remain responsive. Treat 33 ms as a proposed midrange target.
3. Repeat with the original save and a fresh profile. Check a Stage 18 migration, a narrow divider, a mid-fight recruitment jump, a late weapon pickup, a boss transition and an Endless perk draft.
4. Run `npm test` after balance edits. `npm run audit:campaign` covers the 100 expansion missions under Classic. Use the archived March runner for Blitz measurements. Compare one change at a time against the final campaign CSV.
5. Publish only when requested. Verify the intended branch, preserve the existing site's audience, check the static build and confirm the deployed version. Keep private URLs and access details in the owner's archive.

### Copyable restart prompt

> Continue Vertical Vanguard on branch astra/long-campaign. Read AGENTS.md, HANDOFF.md and docs/ARCHITECTURE_AND_MATH.md first, then docs/MARCH_HANDOFF.md, docs/BLITZ.md and docs/KAIZEN.md. The current game baseline is e44558e with 279 passing tests. Keep the opening crowded, the march slow and the weapons immediate. Preserve front-line melee, visible recruits, both control modes, Classic, Endless and existing saves. Reproduce the baseline before changing one variable. Record the device, stage, rank, route, measurements and tradeoffs. Separate automated checks from physical phone results.
