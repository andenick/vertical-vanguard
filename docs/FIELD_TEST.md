# Blitz field test · Rounds 01–10

**Keep the larger recruit gate from Storm Crossing onward.** The forced recruit route went from 112 to 118 clears. It still spent 2.60 seconds longer in melee than the power route on average. The slower road, enemy numbers and contact rules are unchanged. This is a local candidate based on the March release, with human playtests still to do.

[Next rounds](KAIZEN_100.md) · [Original sample](KAIZEN_BASELINE.md) · [History](VERSION_ATLAS.md) · [Web research](WEB_RESEARCH.md)

## What to try

1. Choose **Blitz → Play**. Drag or tap to steer. The squad fires automatically. At the first full charge, look for the shield reminder beside Volley. The active ring now starts full and follows the actual duration.
2. Pause and check your peak army, recruits, losses and Volleys. Check the army total again after it passes 540. The reserve figure is included in that total. Reserve troops contribute to combat without adding more bodies to the display pool.
3. Open **Stages** from Pause. Try changing pace, rank or Pure mode, then close the map. You return to Pause. These choices apply only when you actually launch a stage. The menu shows custom rank and Pure settings once selected.
4. From Stages, enable **Pure Puzzle Mode** and choose **Blackwater → Stage 99**. Take the +110 lane on the left, then repeat with the weapon boost on the right. Which choice gave you more time to reach a crate? A Pure win still awards progression. Use a fresh profile for a clean comparison.
5. In Endless, clear a wave, choose a card and play through a defeat. The final payout keeps the completed wave bonuses. The phone menu shows your best wave.

## What changed the balance decision

The [March sample](KAIZEN_BASELINE.md) found that choosing the recruit lane could leave a slow-steering player unable to reach either weapon. The 500 ms solver lost six recruit-first stages across the full campaign, 70, 79, 85, 99, 109 and 111. Its ordinary route lost only 99.

A +150 gate looked promising across the first 40 forced-choice tests per lane. Across all 118 missions, deliberately choosing +150 worked every time. Ordinary 200 ms steering lost 106 and ordinary 500 ms steering lost 13 and 100. The solver weighs the displayed gate number before crossing. A bigger advertised prize can therefore pull its aim away from the next objective. These outcomes measure an entire route. They do not establish that extra troops cause a human loss.

The next comparison held the level set constant at 61–118, the upper half of the 24-rank curve. Each candidate went through 58 stages and four policies.

| Opening gate | 200 ms | 500 ms | Force recruits | Force power |
| --- | ---: | ---: | ---: | ---: |
| +100 | 56 | 58 | 56 | 58 |
| +110 | 58 | 58 | 58 | 58 |
| +125 | 56 | 58 | 58 | 58 |
| +135 | 57 | 58 | 57 | 58 |

The selected boundary is Stage 69, the start of Storm Crossing and the first chapter with a failed recruit route. This leaves the first eight chapters untouched and makes the choice consistent within each chapter. It also avoids increasing the prize just because someone selected a higher rank. Endless stays at +75. The +110 candidate changes the opening offer alone.

## Final comparison

Runs use recommended ranks and zero upgrades. The standard bot changes its aim every 12 fixed ticks or every 30 fixed ticks. Forced routes aim at their gate over the final six road units and resume 500 ms steering. The idle control remains centered. All five trigger Volley when charged with at least eight enemies or a boss. Contact includes shielded time. Means include losses.

| Policy | Wins | Mean run | Mean contact | Mean peak | Mean time above 540 | Mean losses |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 200 ms | 118/118 | 43.17 s | 9.13 s | 921 | 21.42 s | 111 |
| 500 ms | 118/118 | 42.71 s | 9.72 s | 901 | 20.39 s | 124 |
| Recruits first | 118/118 | 44.06 s | 11.44 s | 923 | 22.36 s | 170 |
| Power first | 118/118 | 42.27 s | 8.84 s | 871 | 18.28 s | 105 |
| Hold center | 0/118 | 18.57 s | 14.98 s | 227 | 0.00 s | 352 |

Both forced policies actually crossed their intended gate in all 118 runs. The power route still has fewer casualties and more victories before the first boss impact, 20 vs 3. Recruiting gives players a bigger peak army and longer clashes. The bot spends almost half the standard run above the visible army limit. A number alone may still fail to convey growth, so round 22 proposes an inexpensive visual standard. There is no evidence yet that either route feels better to people.

## Mechanical and browser checks

- The original 279 tests passed before editing. The field build has 292 passing tests across 11 suites. The additional checks cover Endless bonuses, touching a second finger to the screen, portrait and landscape aiming, both Volley durations, reserve and loss accounting, resets and the chapter boundary. TypeScript, Vite, Node server syntax and whitespace checks passed.
- Chromium WebGL checks ran at 390×844 and 1280×800. Canvas checks ran at 320×650, 390×844 and 844×390. The flows covered title, Armory, canceling map settings, Stage 1, Pause → Stages → Pause, resume, Pure Stage 13, Stage 99 and Classic Endless. The recorded checks reported no console, page, resource or WebGL errors. The Canvas check also simulated a visibility change. The landscape Guards meter moved left after inspection showed it covering the first fork.
- A controlled Chromium Canvas replay of Stage 1 reached three stars in 36.6 simulated seconds. The army grew from 220 with 1,456 recruits and 39 losses to 1,637 survivors. Five Volleys fired. The report matched the trace. Retry reopened play. The standalone HTML was tested from an HTTP response. Direct local-file launch was blocked by the browser’s managed file policy.
- The touch calibration uses a shared approximation of the road width. Test the edge lanes under camera pull on real hardware. Browser emulation establishes layout and functional behavior only. Phone heat, hardware frame rate, accessibility with assistive technology and enjoyment have not been measured.

## Repeat and hand off

From the project root with the existing dependencies installed, use the following checks. The sample runs six policies on 20 stages. The full run uses the five policies above across all stages. Redirect to fresh paths if keeping a control file.

```sh
npm test
npm run build
node --check server.js
git diff --check
npm run --silent audit:blitz > blitz-sample.csv
npm run --silent audit:blitz -- --full > blitz-full.csv
```

To reproduce a candidate without modifying the live game, set the value of the opening additive gate inside the audit just before its first steering decision. For the historical baseline use 75 everywhere. Compare rows by stage and route, including the early aiming change. For the selected build leave it alone. Record results even when the candidate fails.

**Next experiment · 11.** Observe five first-time players on phones without coaching. Record first swipe, first intentional fork, first Volley, first loss, one remembered choice and whether they voluntarily retry. Then compare recruit-first and power-first on Stage 99 with returning players. Keep the site and existing save origin unchanged during testing.
