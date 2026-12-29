# Blitz March balance baseline

This is the historical control. The [field test](FIELD_TEST.md) records the full campaign check, why +150 was rejected and the selected change. For the original numbers, run the audit file against a copy of the March code. The same command in this branch measures the revised build.

**The most useful mobile test is Stage 99 at rank 20.** With a steering decision every half second, the test player chose the 75 recruits, missed both advanced weapons and lost after 42.22 seconds. Prioritizing the damage or fire-rate gate instead gave this player both weapons and a three-star win. The same choice deserves a test with a thumb on a phone.

## Repeat the comparison

These measurements use the March gameplay at `e44558e`, included in `2e5aac5`. After installing the project dependencies, run from the repository root.

```sh
npx vite-node tests/blitz-audit.ts > /tmp/blitz.csv
```

The [runner](../tests/blitz-audit.ts) prints a summary to the terminal and a CSV with one row per run to the redirected file. Use a new file name after changing one variable and compare matching stage and route rows. A missing stage or a run exceeding 85 game seconds stops the audit. The separate `npm test` suite covers all 118 stages at the recommended rank.

The sample spans all 13 chapters with extra late trouble spots. It contains Stages 1, 7, 13, 18, 19, 29, 39, 49, 59, 69, 70, 79, 85, 89, 99, 103, 106, 109, 117 and 118. Each stage runs six times at its recommended rank. The 120 deterministic simulations test routes. They cannot establish human success rates, perceived difficulty or device performance.

The reference route uses [the campaign solver](../tests/strategy.ts) every 30 ticks (500 ms), zero upgrades, and Volley whenever charged with a boss or at least eight enemies present. Each other route varies one policy. The faster solver steers every 12 ticks. The no-Volley run never activates it. Maximum Armory sets every upgrade to rank five. The last two routes steer toward the specified opening gate when within six road units, then resume ordinary steering. Both got their intended gate in all 20 runs. This also changes aim and later positioning, so the experiment measures the whole route.

## What happened

| Route | Wins | Plasma | Mortar | Mean contact (s) | Mean strikes | Mean losses | Wins before first boss attack |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 200ms | 20/20 | 17 | 19 | 11.25 | 30.65 | 161.90 | 2 |
| 500ms | 19/20 | 15 | 19 | 13.53 | 46.05 | 295.65 | 4 |
| noVolley | 10/20 | 9 | 11 | 18.36 | 70.25 | 471.85 | 3 |
| maxArmory | 20/20 | 19 | 20 | 1.74 | 2.15 | 48.60 | 18 |
| recruits | 15/20 | 14 | 15 | 16.13 | 62.00 | 334.55 | 2 |
| power | 20/20 | 18 | 20 | 9.57 | 23.55 | 148.45 | 6 |

Plasma and Mortar count runs that equipped the corresponding weapon. Means include defeats, which can shorten exposure. Contact measures game seconds with at least one living enemy winding up or repeating a melee swing. Strikes include blocked swings. Losses count all soldiers removed, including by gates. The last column counts wins before a telegraphed attack resolved, even if the boss began a warning. A resolved attack can miss.

## Decisions to test next

1. **Help recruits reach the next weapon.** On 70, 79, 85, 99 and 109 the recruit route missed both weapons and lost. The power route equipped both and won on all five. Test one earlier lane cue for the plasma crate, then separately test a slightly different crate position. Check whether the recruit route can clear at least four of the five without weakening the other route. Confirm that touch players can still choose the gate they intended.
2. **Teach Volley while the player steers.** Half-second steering produced 19 wins with automatic Volley and 10 without it. The no-Volley run on 117 lasted only 16.1 seconds. Test a single prompt near the charged button on the first run and compare time to first use and missed steering inputs. Keep the warning optional and check whether one thumb can use it during melee.
3. **Keep upgraded battles interesting.** With maximum Armory the player earned three stars on every sampled stage. In 15 the boss died before its first warning. Try a selectable veteran encounter with escorts already present on boss arrival. Compare completed attacks, time in contact and the feeling of power after upgrades. Preserve normal progression and road speed.
4. **Show growth after the formation fills.** The 500 ms reference gained its first recruits at 2.04 seconds on average, took its first loss before the opening gate on 19 stages, and reached the gate at 5.05 seconds on average. Its army exceeded the 540-soldier display limit on 14 stages, averaging 14.80 seconds above that limit across all 20. Stage 18 peaked at 1,877 soldiers. Test a reserve standard or a reinforcement animation on that stage. Check that players understand their army kept growing and measure frame time on the same phone before adding more models.

## Reading the trace

The times `gain`, `loss`, `gate`, `plasma`, `mortar` and `boss` are seconds from the start to the first matching event. Zero means the event never occurred. `choice` refers only to the first gate pair. `blocks` counts shielded strikes. `tells` counts boss warnings, and `attacks` counts completed telegraphed attacks, excluding breach damage. `overCap` counts seconds above the allied display limit. `peak` and `end` are simulation counts. The trace does not attribute casualties to individual sources.

## Opening gate experiment

In an isolated copy of March, the same 500 ms player prioritized recruits on all 20 stages. The control repeated every measured field from the original recruit run. Each alternative changed only the opening recruit reward. Bonuses in the last five rows apply alongside the original 75 soldiers. The other gate kept its original stats.

| Recruits or extra bonus | Wins | Plasma | Mortar | Mean contact (s) | Mean time over 540 (s) | Failed stages |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| 75 (control) | 15 | 14 | 15 | 16.13 | 17.08 | 70, 79, 85, 99, 109 |
| 100 | 18 | 17 | 18 | 13.43 | 20.46 | 13, 70 |
| 125 | 19 | 18 | 19 | 12.10 | 22.28 | 13 |
| 150 | 20 | 18 | 20 | 11.73 | 23.80 | None |
| 175 | 19 | 18 | 19 | 12.21 | 24.64 | 70 |
| 200 | 19 | 18 | 19 | 11.99 | 26.94 | 109 |
| Shield for 2 s | 19 | 18 | 19 | 12.36 | 21.82 | 109 |
| Shield for 4 s | 19 | 18 | 19 | 12.46 | 21.82 | 109 |
| 10% more damage | 19 | 19 | 19 | 11.34 | 22.48 | 13 |
| 15% more damage | 19 | 18 | 19 | 10.89 | 20.61 | 109 |
| 10% faster fire | 19 | 19 | 19 | 11.27 | 22.94 | 13 |

**Repeat the variants.** Copy the audit into a separate checkout of the March revision and run only the `recruits` route for this table. For count tests, set the opening `pairId === 'blitz'` additive gate's value before the first steering decision. Changing only the number awarded on crossing would leave the solver aiming at the original value. For bonus tests, leave that value at 75. On crossing that gate, either set `shieldActive` and raise `shieldTimer` to at least the stated seconds, or multiply the corresponding `damageMult` or `fireRateMult` by 1.10 or 1.15 for the remainder of the stage. The shield grants no extra fire. Reset everything between runs.

**Independent stage check.** After selecting 150, repeat on Stages 2, 6, 8, 12, 14, 17, 28, 38, 48, 58, 68, 78, 84, 88, 98, 100, 104, 108, 110 and 116. Both 75 and 150 cleared all 20 through the recruit gate. Mean melee contact fell from 11.47 to 10.46 seconds. Mean time above the display cap rose from 25.63 to 29.30 seconds. The original power route also cleared all 20.

**Check the other lane again.** With 150 displayed on the recruit gate, the power route still won 40/40 across both samples. It averaged 9.81 seconds of contact in the first sample and 9.41 in the second. A changed number can alter earlier aiming, even when the solver ultimately chooses the same gate.

**Recommendation.** Test 150 on the full Blitz campaign with ordinary steering and both opening choices. It was the only tested change that recovered every recruit-route loss in the original sample. Larger awards also produced losses, so recheck stages 13, 70 and 109 carefully. A larger army spends longer above the visual limit. Check that growth still reads clearly and that melee remains exciting. Preserve the original Endless and Classic rules until they have separate measurements.
