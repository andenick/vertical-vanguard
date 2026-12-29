# Vertical Vanguard · 100 rounds of Kaizen

**The player should feel the army growing, see the line buckle and know exactly when to turn the fight.** Keep the first shot immediate, the march deliberate and a retry one tap away. The next 100 rounds start with Blitz March at `2e5aac5`. Rounds 01–10 are the local field test. Rounds 11–100 are proposed experiments. Human enjoyment and physical phone performance remain open questions.

[Version atlas](VERSION_ATLAS.md) · [Web findings and sources](WEB_RESEARCH.md) · [March probe](KAIZEN_BASELINE.md) · [Field test results](FIELD_TEST.md)

## How to run one round

1. **Pick one decision.** Name the player, stage, pace, rank, save, input and device. Save a short baseline recording or deterministic trace. Choose the measure and the worst regression you will tolerate before changing the game.
2. **Build one reversible difference.** Change a single rule, cue or encounter. Keep a control version. Use the same input replay for technical comparisons, then let a person change their strategy.
3. **Try to disprove it.** Test a near miss, a dominant strategy and a slow thumb. Include muted sound and reduced motion for cues. Vary one other factor only in a separate run. Record the first confusing moment and the player's words.
4. **Decide.** Keep, revise or revert. If a prerequisite fails, spend the next round repairing or replacing it. Preserve the rejected idea and the measurement. A failed experiment is useful evidence.
5. **Every tenth round**, compare the combined build to the last accepted build. Promote only after regressions are cleared. Continue parallel research on later ideas while one owner integrates combat changes. A feature that survives in isolation can still fail in combination.

### Measures that matter

- **Fun.** Offer a stop after one run. Record voluntary retries, the decision the player remembers, whether a defeat felt avoidable and a 1–5 enjoyment rating. Never substitute bot wins for fun. For a first pass use five fresh players and five returning players. Counterbalance A/B order within each group and test the opening once per newcomer. Report raw counts, include dissent and repeat borderline results on a different group.
- **Pacing.** Preserve the 220 vs 306 opening, the 5.55–6.10 road speed range and early fire. On the same 200 ms route, investigate first kills later than 0.25 s and campaign means outside 38–50 s or 7–13 s of contact. These are proposed investigation thresholds based on March, not a quota for each stage.
- **Challenge.** Check all 118 recommended stages without Armory in both paces. Require a viable route and preserve zero stationary Blitz clears. Also compare 500 ms steering, forced gates, delayed or unused Volley and fully upgraded play. Investigate any newly impossible choice. Do not adjust an individual level solely to make a particular bot win.
- **Mobile.** Compare the same device, browser, brightness and power mode for three consecutive crowded runs. Separate loading and overlays from active frames. Report median and 95th percentile frame time, quality drops, touch lag and heat after ten minutes. Proposed midrange target is p95 at most 33 ms during combat. Record low-end results separately. Check 320×650, 390×844, 412×732, 844×390 and desktop 1280×800.
- **Integrity.** Run `npm test`, `npm run build`, `node --check server.js` and `git diff --check`. Keep the headless 60 Hz sim, swept hits, exclusive gates, locked boss warnings, frontline stops and both renderers. Preserve existing progress and offline play. No paid power, enforced wait, base chores or mandatory sign-in.

### Parallel work and ownership

The encounter designer owns stage data. The simulation owner integrates rules and keeps snapshots stable. The presentation owner can mock reports against fixture snapshots. The playtest owner keeps an unchanged build, checks human feedback and challenges the results. Audio and visual work use the same event definitions. Only one branch changes a given balance variable at a time. Track each decision with the round ID, build, player cohort, route, before and after, caveat, rollback and next question.

## 01–10 · Make every soldier count

**Local field test.** Start with the current build, correct observed problems and compare the next build against the same inputs. See the field report for actual results.

| Round | Change or investigation | Test and decision |
| --- | --- | --- |
| 01 | Reconstruct the playable history. Compare Classic, original Blitz, Battalions and March. | Match the archive against source and replay all 118 March clears. Keep the slow March rules if timing, kills and survivors agree. |
| 02 | Add an audit for six steering and equipment policies. | Repeat 120 deterministic runs. Keep the tool if the same inputs reproduce the same rows and expose at least one decision worth changing. |
| 03 | Keep earned Endless boss gold on defeat. | Finish two waves, then lose to damage or a gate in both paces. Bank each bonus and kill payout once. Restart at zero. |
| 04 | Calibrate horizontal steering to the road in landscape and keep the first thumb in control. | Aim at the left lane on portrait, landscape and desktop. Require error under 0.05 world units in the input fixtures. Check a second touch and cancellation. |
| 05 | Use the actual shield duration for the Volley ring and name its benefits on the first charge. | Check 100% at activation and 50% midway for 1.85 s Blitz and 3.2 s Classic. Repeated presses must count once. |
| 06 | Show how many allies are fighting in reserve after the first 540. | Cross 540, then fall back through it. Verify the reserve count is part of the total and adds no soldier meshes. |
| 07 | Give Pause and Results an army report and a tactical hint. Show the Endless record on the phone menu. | Compare peak, recruits, losses and Volleys with a known run. Check an oversized penalty, retry reset, a 320 px screen and the zero-upgrade state. |
| 08 | Preserve Pause while browsing Stages and apply map options only on launch. Pause on tab hide. | Change pace, Pure and rank, dismiss the map, then resume. Require the original settings and unchanged combat. Confirm a real launch applies the new choices. |
| 09 | Compare opening reinforcements with the power lane. Try counts, shielding and weapon bonuses. | Reject any change that loses a standard clear or enables center camping. Compare both forced choices at 500 ms. Preserve Classic and Endless. |
| 10 | Integrate the field test and inspect the build on both renderers. | Recheck five routes per stage, all tests and browser flows. Archive the sample, rejected balance changes and phone questions. Keep deployment separate. |

## 11–20 · Win the first minute

**Next playtest.** An unfamiliar player should steer, recruit, dodge and trigger Volley without leaving battle. Start from a fresh profile on Stage 1. Repeat Stage 99 on a mature save.

| Round | Change or investigation | Test and decision |
| --- | --- | --- |
| 11 | Observe the opening silently before giving any instructions. | Log first swipe, first deliberate gate and reason for death with five new players. Use the most frequent misunderstanding for 12. |
| 12 | Try one fading “Drag to steer · Auto fire” cue on first contact. | Compare fresh groups with and without the cue. Keep if at least 4/5 steer before the first gate without more missed dodges. |
| 13 | Position the first fork and threat display for wide phones. | At 844×390 tap each visible lane in both renderers with boss pull and normal framing. Require 9/10 intended choices and no covered fork label. |
| 14 | Lift the first plasma crate marker above shields only while the lane is obstructed. | Compare Stages 70, 85, 99 and 109. Retain if more players locate the crate and no hazard ring is hidden. |
| 15 | Draw a subtle trail from a picked-up weapon to the weapon tier display. | Ask five players to identify the new weapon immediately. Keep if four can do so muted and the trail never crosses the danger marker. |
| 16 | Offer the Volley button on the opposite side for left-handed play. | Test both grips at 320 px while steering. Require a 44 px active target, no unintended lane change and saved preference after reload. |
| 17 | Try a short shield symbol beside ready Volley for players who overlook the text. | Log first use, attacks blocked and false taps with one thumb. Keep only if first-use rate improves with no increase in false taps. |
| 18 | Mark flippable red gates with a cracked rim and a directional sign. | Use grayscale clips with fixed penalties as decoys. At least 4/5 should identify what shooting changes before contact. |
| 19 | Explain the last damaging event on defeat using a recorded source. | Force melee, shell, gate and breach defeats, including two events in one tick. Require accurate causes and one actionable suggestion each. |
| 20 | Repeat the first minute with only the cues that helped. | At least 4/5 newcomers should explain how to recruit and shield. Compare voluntary retries and revert any overlay that obscures a decision. |

## 21–30 · Give recruitment a strategy

**Dependency.** Use the opening audits and completed tutorial checks. Preserve rapid fire while the player spends longer building a force.

| Round | Change or investigation | Test and decision |
| --- | --- | --- |
| 21 | Stress the +110 fork against delayed decisions. | Replay Stages 69–118 at 350, 650 and 800 ms with late Volley. Flag a loss gap above 15 percentage points between choices for a human inspection. |
| 22 | Try a single rear standard that changes with reserve size. | Compare Stage 18 at 540, 800 and 1,200 allies. Keep if 4/5 can order the three strengths without reading the number and draw calls rise by at most one. |
| 23 | Offer a fixed rescue against a capped percentage rescue. | Compare armies of 150, 300 and 600. The better choice must change at a predictable count, with exactly one payout on a seam. |
| 24 | Preview the divider lock point with two roadside markers. | Steer through Stage 13 on the last valid tick and one tick later. Keep if the visible cutoff matches collision and wrong-side attempts decline. |
| 25 | Put a vulnerable neutral squad behind a screen of guards. | Test early rescue, late rescue and ignoring it. Require two viable approaches, one payout per survivor and no neutral hit by friendly fire. |
| 26 | Animate a small file moving into the formation after a large rescue. | Capture the same pickup below and above the display cap. At least 4/5 should notice the join without losing the next hazard. |
| 27 | Test a slowly sliding rescue lane against a fixed safe lane. | Sample 12 start phases. Require a reachable target on every phase and a stable label during the final half second. |
| 28 | Stagger two recruit opportunities across a forest bend. | Compare mirrored placements at equal health. Keep if players sometimes defer the first pickup to secure the second and both routes can finish. |
| 29 | Test a costly rescue that postpones an upgrade. | Record army size at the boss, damage and route preference. Reject a choice that loses all three measures in both early and late chapters. |
| 30 | Run a recruitment tournament across three chapters. | Compare plain gates, rescues and a mixed route at the same pace. Advance only patterns that players can explain and would choose again. |

## 31–40 · Make enemies worth learning

**Dependency.** Use the 24 existing hostile profiles first. A new role needs a recognizable silhouette, a counter and a bounded combat cost.

| Round | Change or investigation | Test and decision |
| --- | --- | --- |
| 31 | Replace the field guide color dots with seven original gear silhouettes. | Hide the names and sort sword, shield, spear, staff, bow, hammer and bomb. Require 80% recognition at phone size in grayscale. |
| 32 | Highlight the healing link from a field surgeon only while healing. | In Briar Hollow compare target selection with three decoy staff carriers. Four of five players should find the healer within two seconds. |
| 33 | Give the war drummer a visible beat when nearby troops rally. | Compare attack timing on either side of its four-unit aura. Effects must stop when it dies and never raise the march above its cap. |
| 34 | Give a ward keeper a breakable-looking arc that fades as protection ends. | Place ward and healing effects together. Players should identify which ally is protected and how to remove the protection. |
| 35 | Expose a sapper’s blast radius when its pack ignites. | Shoot near enemies, near a keg and at contact. Check chain attribution, one detonation and fewer avoidable losses. |
| 36 | Show the night knife draining charge through a cut in the Volley ring. | Trigger a shielded and an unshielded strike. Require exact charge deltas and no feedback for a drain that was blocked. |
| 37 | Add a split warning to the bone caller’s crest. | Kill one at the frontline and one on a flank. Both runners must appear once, stay ahead of the line and count toward threat. |
| 38 | Prototype a standard bearer that holds a formation together without speeding it up. | Compare focus fire with broad sweeps at equal total health. Keep if removing the bearer opens a visible gap and preserves melee stops. |
| 39 | Prototype a bridge engineer who briefly reinforces one enemy file. | Verify a signal before bracing and two ways to counter it. Reject permanent blockages and any forced damage at a divider. |
| 40 | Test mixed groups without their names or colors. | Compare six clips to the old roster. Require better role identification, 4/5 correct counters and unchanged frame targets before expanding the guide. |

## 41–50 · Make weapons feel different

**Dependency.** Use the crate recognition test from 14. Compare the same pack, distance and firing time with each weapon. Keep the existing projectile and audio budgets.

| Round | Change or investigation | Test and decision |
| --- | --- | --- |
| 41 | Build a local practice lane with a shield file, two barrels and a moving pack. | Start every weapon on the same recorded layout. Require repeatable hits, time to break and no gold, stars or unlock changes. |
| 42 | Give the plasma lance a narrow trace through pierced targets. | Count enemies struck in a file of seven. Show exactly the pierced targets, including a blocker test. Avoid hiding rear health bars. |
| 43 | Show the mortar’s landing radius with a short scorched edge. | Compare isolated and clustered targets. At least 4/5 players should pick mortar for the cluster without reading a stat. |
| 44 | Differentiate guns by rhythm with short, original impact sounds. | Match sound to weapon in a blind test. Keep recognizable sounds within existing rate limits and verify silent starts while muted. |
| 45 | Give the champion a visible target preference for an exposed specialist in practice. | Compare identical packs with and without the champion. Require a distinct threat removed earlier without stealing the player’s gate shots. |
| 46 | Test two simultaneous barrel lanes that reward splitting fire across a seam. | Compare left, seam and right steering. Each must have a measurable benefit and crossing a gate pair must still grant one reward. |
| 47 | Offer plasma retention versus mortar conversion on an optional route. | Compare long files, open crowds and single bosses. Reject if one choice wins on all three measures of damage, survival and pickup time. |
| 48 | Show what a duplicate weapon actually grants. | Verify displayed damage against the live calculation in both paces. Five repeated pickups must display the true effect without text buildup. |
| 49 | Prototype a Volley that trades some burst duration for armor breaking in practice. | Compare shield columns with unarmored waves. Require a niche against armor and a measurable cost against light troops. |
| 50 | Run a blind choice test across six weapons and three scenarios. | Keep changes if players can explain at least two useful matchups and prefer more than one loadout. Confirm no projectile tunneling at max upgrades. |

## 51–60 · Build boss fights that survive upgrades

**Dependency.** The March sample had 18 of 20 fully upgraded wins before an attack resolved. Test veteran encounters as an optional challenge. A player who earned a quick normal win keeps it.

| Round | Change or investigation | Test and decision |
| --- | --- | --- |
| 51 | Measure first warning, first impact and time to kill for each boss family. | Compare no, half and full upgrades across all chapters. Identify which family most often disappears before a meaningful decision. |
| 52 | Test a veteran entrance with two shield files already in place. | Compare against 51. Aim for a resolved warning on 15 of the original 20 max-upgrade stages without an invulnerable timer. |
| 53 | Let a flanking shot remove the warlord’s shield support. | Compare ignoring and focusing the support. Both paths must work, one buying time and one preserving more soldiers. |
| 54 | Telegraph the juggernaut’s target with a road groove visible under infantry. | Move rapidly after lock. Require fixed target and clock, one safe lane and at least 4/5 correct predictions. |
| 55 | Let a fire wall leave a safe corridor that can be seen through smoke. | Inspect each gap at both road edges and with a divider. Reject a pattern if a legal steering trajectory cannot clear it. |
| 56 | Stagger the colossus’s boulders and a rescue window. | Test early and late rescue at 500 ms steering. Keep if both allow survival and the late path costs a visible tradeoff. |
| 57 | Try a short counterattack opportunity after a clean dodge. | Compare a clean dodge, a shielded hit and taking damage. Trigger once on the intended case with no repeated reward from edge movement. |
| 58 | Check artillery and boss overlap as one combined puzzle. | Sample the legal horizontal positions each tick during simultaneous warnings. Require at least one reachable escape path or stagger the hazards. |
| 59 | Make a veteran finale choose its escort from two visibly announced formations. | Replay both escorts from the same stage. Require different first targets, stable seeds and a zero-upgrade win for each. |
| 60 | Compare the optional veteran set with ordinary boss runs. | Ask five veterans which fight they would repeat. Keep only if a majority prefer the challenge and normal kills, saves and locks are unchanged. |

## 61–70 · Grow the campaign through distinct missions

**Dependency.** Start each prototype as a selectable practice encounter with no progression writes. Advance a mission only if a player can name what they do differently there. Scale accepted ideas to a chapter after 70.

| Round | Change or investigation | Test and decision |
| --- | --- | --- |
| 61 | Create a mission format with a seed, objective, success rule and reward preview. | Load a valid and a corrupt mission. Require deterministic content, clear rejection of invalid data and no change to the existing 118 IDs. |
| 62 | Build “The Last Ferry”, a bridge rescue with a one-way commitment. | Rescue either flank with no Armory. Both must reach the ferry. A late switch should fail visibly at the divider. |
| 63 | Build “Lantern Wood”, a forest ambush with staggered supply wagons. | Compare following one wagon and crossing between them. Keep if timing changes the outcome without obscuring either cue. |
| 64 | Build “Market Bell”, a town defense decided by three waves held at the line. | Complete it with two different weapons. Require held enemies to attack repeatedly, no bypass and a clear count of waves left. |
| 65 | Build “Powder Road”, an ordered chain of kegs and a risky rescue. | Detonate in both directions. Verify bounded chains and a deliberate reason to delay at least one shot. |
| 66 | Build “Twin Standards”, where the larger rescue and the safer flank alternate. | Mirror the route and compare captures. Reject a permanent dominant side and any opening that requires guessing. |
| 67 | Build “Rear Guard”, a retreat in which survivors matter more than kills. | Clear via one defensive and one aggressive plan. Confirm scoring rewards the advertised objective and stays independent of main stars. |
| 68 | Build “The Broken Span”, a siege across alternating narrow crossings. | Verify divider exit and re-entry for 3, 220 and 540 soldiers. Require the actual steerable core to fit at both edges. |
| 69 | Build “Crown Relay”, a three-encounter expedition with one carryover choice. | Replay a rescue, repair and weapon path. Compare final strength and verify retry cannot duplicate rewards. |
| 70 | Select the strongest missions for a small optional chapter. | Blindly shuffle clips with current stages. Keep missions that 4/5 players identify by action and want to replay. Check all approved missions in Pure. |

## 71–80 · Improve realism without losing the battle

**Dependency.** Use a fixed scene with full ranks, two crate labels, artillery and a boss. Match the same camera, frame and quality tier for each comparison. Profile on a real phone before increasing detail.

| Round | Change or investigation | Test and decision |
| --- | --- | --- |
| 71 | Record a hardware baseline with 540 allies and 480 visible enemies. | On two phone classes, log frame percentiles, input delay, heat and draw calls through three runs. Identify the limiting pass before changing assets. |
| 72 | Give the nearest soldiers planted boots and opposing arm swing. | Compare slow-motion foot contact on a moving road. Reject visible skating, synchronized sliding or a new draw call per soldier. |
| 73 | Give recruits a short transition into veteran uniforms as they reach the line. | Track a group through a lane switch. Players must still distinguish allies from neutral recruits, including in grayscale. |
| 74 | Separate flash, debris and smoke timing in the largest blasts. | Stack six blasts over a warning. Require the hazard outline and next reward readable throughout and keep the six-pair blast limit. |
| 75 | Refine material contrast on helmets, shields and weapon barrels. | Compare at full and reduced resolution in town and forest. Require stronger gear recognition without bright flicker at distance. |
| 76 | Add contact shadows at the front where the two armies collide. | Inspect a sidestep, pileup and retreat. Keep only if more players identify the contact line and p95 stays in budget. |
| 77 | Vary reserve march phases so distant ranks read as people. | Compare 220 and 540 formations. Require distinct motion without extra per-soldier objects or visible sheet seams. |
| 78 | Give each chapter one distant landmark that signals a coming decision. | Show a still from each biome. Players should recognize the landmark without mistaking it for a target or losing road contrast. |
| 79 | Provide a low-motion path for shake, sparks and intense flashes. | Compare reduced-motion footage with normal play. Require identical combat traces and every danger cue still readable without movement. |
| 80 | Run the approved art changes together during a ten-minute phone session. | Compare with 71 at matched quality. Cut distant detail first if p95 regresses by over 10% or exceeds 33 ms on the midrange target. |

## 81–90 · Give veterans reasons to return

**Dependency.** March’s precise solver could afford the entire Armory by Stage 14. Test side goals, personal records and distinctive builds before adding another level of raw damage.

| Round | Change or investigation | Test and decision |
| --- | --- | --- |
| 81 | Track local personal bests separately by pace and upgrade rules. | Record two identical scores, a slower run and a new best. Require stable ties, visible phone records and no mixing Pure with upgraded scores. |
| 82 | Add a seeded Endless practice code for sharing a challenge offline. | Replay the same code after reload with the same inputs. Require matching waves and drafts, and clear rejection of unknown versions. |
| 83 | Record a local input replay for a close finish. | Reproduce the first divergent tick at 30, 60 and 120 Hz display cadence. Reject incompatible rulesets and never award replay gold. |
| 84 | Offer a three-wave challenge using one of two starting perks. | Compare a pierce build and a rescue build. Verify deterministic drafts and at least one viable finish with each. |
| 85 | Test an optional daily seed with a permanent archive of prior seeds. | Check local midnight, daylight-saving changes and offline return. Require no missed-day penalty and no effect on the normal campaign. |
| 86 | Add a chapter medal for a skill such as dodging three locked attacks. | Verify successful, shielded and failed dodges independently. A medal must never block a stage or alter its stars. |
| 87 | Let surplus gold purchase a visible banner color at a fixed price. | Test preview, purchase, repeated tap and reload. Require identical damage output and a clear preview before spending. |
| 88 | Try a commander who exchanges starting power for a stronger rescue. | Compare both commanders at ranks 1, 12 and 24. Require a real cost to the choice. Pure ignores the commander. |
| 89 | Offer a local challenge rematch from the report with the prior seed and goal. | Start a retry in one tap. Preserve the original rank, pace and perks, and label any rules that changed since the record. |
| 90 | Hold an unprompted return session with the accepted goals. | Offer a free choice of campaign, rematch or stopping. Keep goals players voluntarily revisit and remove any that feel like a daily obligation. |

## 91–100 · Make the game dependable on phones

**Dependency.** Record the exact build and save version before every migration test. Use throwaway profiles. Hosting changes require a separate release decision.

| Round | Change or investigation | Test and decision |
| --- | --- | --- |
| 91 | Automate the main browser path for touch and keyboard. | Start, pause, browse, close, resume, rotate, lose, retry, draft and reload. Require no uncaught errors, missing resources or hidden play under a modal. |
| 92 | Capture a compact local performance report. | Compare active frame samples against a known timing trace. Exclude hidden tabs, pause and loading. No network requests or device identifiers. |
| 93 | Version an export of progress, settings and optional records. | Round-trip a fresh save, a Stage 18 save and a complete campaign. Preserve valid upgrades and show what the file includes. |
| 94 | Add an import preview with a reversible local backup. | Try malformed, older, newer and valid files. Preserve live progress until explicit acceptance. Verify rollback after interrupted writes. |
| 95 | Test a phone home-screen install and offline startup. | Launch after airplane mode, switch between versions and reopen an older saved run. Require playable cached assets, coherent updates and no origin surprise. |
| 96 | Exercise graphics context loss and fallback. | Force context loss mid-rally. Restore or safely pause into Canvas without duplicated simulation steps, audio or gold. |
| 97 | Bound resource use across 50 restarts. | Track texture caches, meshes, listeners, sound nodes and browser memory. Reject monotonically growing pools or multiple active input handlers. |
| 98 | Build a full rank and stage risk map for both paces. | Run all 2,832 combinations per pace. Investigate failure clusters and inverted difficulty. Log bot failures as leads, preserve all recommended-route wins. |
| 99 | Conduct a fresh-device and returning-player rehearsal. | Replay 1, 13, 19, 70, 85, 99, 103, 106, 109 and 118, then an Endless draft. Require no lost progress and compare fun and heat with 11 and 71. |
| 100 | Freeze a candidate, document what survived and choose the next question. | Verify checksums, original saves, accessibility, offline launch and rollback. Archive decisions, remaining risks and one copyable next experiment. Publish only when authorized. |
