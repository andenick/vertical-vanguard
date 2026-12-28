# HANDOFF.md — V1 Verified Baseline, Learnings Log & Astra Continuation Roadmap

> **Current release** • [Blitz March handoff](docs/MARCH_HANDOFF.md) covers the 118-stage build, 279 tests and the updated restart prompt. The original V1 record follows.

**Date:** 2026-12-26  
**Project Name:** Vertical Vanguard (renamed from internal working title *Total Vanguard* before V1 GitHub publish)  
**Repository:** `https://github.com/andenick/vertical-vanguard`  
**Owner:** `andenick`

---

## 1. Verified V1 Baseline

V1 is a complete, playable, standalone 3D vertical-scrolling battle game replicating **Total Battle's** viral demo without any city-building mechanics. Everything below was executed and verified before handoff:

- **Simulation & Solvability (`npm test`)**: **28 / 28 tests passing** (`vitest run`).
  - `tests/sim.test.ts`: 6/6 passed (swept collision anti-tunneling, red→blue shootable gate flip, paired-gate mutual exclusion, stone bridge divider clamping, explosive keg chain blasts, armory purchase & overspend block).
  - `tests/bosses.test.ts`: 3/3 passed (anti-cheese jiggle invariance, dodge vs. stationary hit inside locked zones, relentless zero-DPS breach).
  - `tests/solvability.test.ts`: 19/19 passed (**all 18 campaign stages** beaten in **Pure Puzzle Mode with 0 Armory upgrades**, plus Endless Gauntlet wave 1 → boss kill → `card_draft` → pick perk → wave 2 resume with no NaNs).
- **TypeScript & Build (`npm run build && node --check server.js`)**: Clean exit code `0`.
  - Bundle size note: `dist/assets/index-*.js` is ~825 KB raw / ~225 KB gzip (single chunk containing `three`).
- **Live Browser Playtest (Chromium, `1280×800` desktop + `390×844` mobile portrait)**:
  - **0 JS runtime errors, 0 page errors, 0 WebGL errors, 0 network resource errors** after V1 polish pass.
  - Verified Title Screen with live 3D town backdrop, Stage Select (3 acts / 18 stages + Pure Puzzle Mode toggle), Battle Armory (6 instant upgrades, zero timers), Stage 1 active combat (weapon upgraded `Service Rifle` → `Rapid Carbine`, squad `×3` → `×6`, threat bar decremented, Overdrive charged `0%` → `30%`), Pause/Resume, Stage 13 bright stone bridge with central divider & neutral grey recruits, and Endless Gauntlet (`WAVE 1`).

---

## 2. Bugs Found, Fixes Applied & Key Learnings

Every surprise hit during V1 development is documented here so Astra does not re-learn them:

### L1 — Boss Approach Timer vs. Breach Pressure (`src/sim/bosses.ts`)
- **Symptom**: `tests/bosses.test.ts` failed the 48 s zero-DPS breach test — the boss reached only `z = 1.89` (target `>= 2.1`).
- **Root Cause**: `boss.stateTimer` started at `1.5s` while `boss.z` started at `-36` with `approach` speed `11.5 u/s`. At `t = 1.5s`, the boss was still at `z = -18.75`, so it prematurely switched into slow `march` speed (`0.44 u/s`) 5.25 units behind the intended arena entry (`-13.5`).
- **Fix Applied**: Raised `approach` speed to `14.0 u/s`, added `if (boss.z < -13.6) return;` before exiting `'approach'`, and raised `march` speed to `0.48 + phase * 0.1` (`0.65 + phase * 0.14` for `crimson_juggernaut`).
- **Lesson**: Always gate state-machine distance transitions on spatial position, not timer alone.

### L2 — Offline / Sandboxed Console Errors (`index.html`, `src/styles/app.css`)
- **Symptom**: First browser playtest reported 3 resource errors: `ERR_TUNNEL_CONNECTION_FAILED` on `fonts.googleapis.com` and `404`/`403` on `/favicon.ico`.
- **Fix Applied**: Replaced external Google Fonts `<link>` tags with a local serif/sans stack (`'Palatino Linotype', 'Book Antiqua', Georgia, serif` + `system-ui`) and embedded an inline data-URI SVG shield favicon in `index.html`.
- **Lesson**: Zero external runtime asset dependencies guarantees clean console health offline, in mobile webviews, and in CI headless browsers.

### L3 — Camera Edge Clipping & Remaining Ultra-Narrow Portrait Nuance (`src/render/scene.ts`)
- **Symptom**: Initial camera `(0, 15.8, 14.0)`, `lookAt(0, 0.4, -7.8)`, `fov=44` clipped the far-left soldier and squad count badge when steering all the way to the left road boundary (`x ≈ -4.2`) on `450×800` desktop (`9:16`) and `390×844` mobile.
- **Fix Applied**: Pulled camera back to `(0, 17.8, 16.4)`, `lookAt(0, 0.2, -5.6)`, `fov=48` (`aspect >= 0.58`) / `53` (`aspect < 0.58`). Desktop left-edge framing now has generous margin.
- **Remaining Edge Case for Astra (P0)**: At `390×844` (`aspect = 0.462`, narrower than `9:16`), the blue squad body stays cleanly inside the viewport at the far-left wall, while the left border of the floating `3` squad count sprite sits **flush against `x = 0px`**. Fix by computing vertical FOV dynamically from a guaranteed horizontal FOV (`const hFovRad = ...; vFov = 2 * atan(tan(hFovRad / 2) / aspect)`) and clamping `this.squadBadge.position.x` to `±(ROAD_HALF_WIDTH - 1.25)`.

### L4 — Bottom-Right Overdrive Button Occlusion on Narrow Mobile (`src/styles/app.css`)
- **Symptom**: At `390×844`, the original `74×74` opaque Overdrive button obscured incoming right-lane gates/barrels passing near `PLAYER_Z`.
- **Fix Applied**: Resized `#btn-overdrive` to `62×62` with `opacity: 0.56` while charging (`0.92` when ready).

### L5 — Rename Note: Local Storage Save Key (`src/sim/armory.ts`)
- Internal working title *Total Vanguard* was renamed cleanly to **Vertical Vanguard** across `package.json`, `index.html`, `server.js`, `src/App.tsx`, `src/ui/TitleScreen.tsx`, and `SAVE_STORAGE_KEY` (`v1_vertical_vanguard_save`). There is no migration needed because V1 had not been publicly released.
- Note on repo location in this VM: `/home/antigravity` is `$HOME` (contains OS dotfiles), so the clean Git repository lives at `/home/antigravity/andenick/vertical-vanguard`.

### L6 — Browser Research Findings (Reddit Block)
- During visual reference gathering, `reddit.com` returned HTTP 403 (`network security / login block`) in the headless browser, whereas Google Play Store, Apple App Store, CodeCrush blog, and Steam loaded HTTP 200 cleanly. Textual strategy details from `r/TotalBattle` were gathered via web search snippets; pixel-level visual anatomy came directly from the live official App Store & Google Play screenshots (all listed in [`docs/RESEARCH_AND_GAME_DESIGN.md`](docs/RESEARCH_AND_GAME_DESIGN.md)).

---

## 3. Prioritized Continuation Roadmap for Astra

### P0 — Visual Polish, Game Feel & Mobile Perfection
1. **Guaranteed Horizontal FOV Camera + Badge Clamping** (`src/render/scene.ts`): Lock horizontal FOV so the entire 10-unit road + curbs + squad count sprite stay padded on narrow phones (`360–414 px` wide, including `390×844`).
2. **Richer 3D Models & Weapon Differentiation** (`src/render/models.ts`, `src/render/scene.ts`):
   - Give player soldiers distinct limb/helmet silhouettes, recoil kick animation on shot, and visible weapon swaps on their hands per `WeaponTier` (wide-bore blunderbuss, rotating 3-barrel minigun, glowing cyan plasma lance, fat mortar tube).
   - Add muzzle flash sprites at weapon tips + tracer elongation proportional to bullet speed.
   - Animate **Bombardier** mortar shells arcing through 3D space (parabolic Y curve from enemy to locked target circle) and **Inferno Demon** flying fireballs + **Siege Colossus** rolling boulders.
3. **Gate & Barrel Juice**:
   - Add a brief shatter/fade animation when a paired gate's sibling (`pairId`) is atomically destroyed (currently it vanishes instantaneously).
   - Add Boss **phase notch ticks** at `65%` and `32%` on `#hud-threat-bar` when `isBoss` is true.
   - Add a grand **fortress archway / castle gate finish prop** behind the boss on Stage 18 (*Colossus of the Abyss*) and subtle floating water foam stripes in the `bridge` biome.
4. **Title Screen Framing**: On the title overlay (`src/ui/TitleScreen.tsx`), shift the idle attract squad position slightly higher (`z = 0.5`) so the cobalt-blue soldiers are fully visible above the `PLAY CAMPAIGN` / `BATTLE ARMORY` buttons instead of tucked partly behind them.
5. **Code-Splitting**: Split `three` into a dedicated vendor chunk in `vite.config.ts` (`build.rollupOptions.output.manualChunks`) to eliminate Vite's 500 KB chunk-size warning.

### P1 — Core Mechanics Depth & Content Expansion
1. **Diegetic Micro-Tutorial (Stages 1–2)**: Non-blocking 1-line floating tips anchored to world objects ("SHOOT RED TO FLIP", "SPLIT FIRE BETWEEN LANES") that fade out automatically after the player performs the action or passes the object — zero modal walls.
2. **Selectable Theme Packs (Post-Core Feel)**: Because `src/sim/` is completely theme-agnostic, add a theme switcher wrapping `src/data/biomes.ts` + `src/render/models.ts` for:
   - *Classic Medieval* (default — shipped in V1)
   - *Modern Zombie Highway* (*Last War* flavor: asphalt highway, SUVs, zombies, tactical rifles)
   - *Sci-Fi Starfleet* (orbital bridge, energy drones, plasma turrets)
   - *Pure Archery* (*Arrow a Row* flavor: bowmen, swords, wooden forest banners)
3. **Daily Seeded Gauntlet**: Deterministic `YYYY-MM-DD` Endless run seed using the existing LCG PRNG (`src/sim/endless.ts`) with separate local best tracking.
4. **Commander Loadouts & Instant Milestones**: Unlockable zero-timer starting squad perks (e.g., *Sharpshooter* `+1 gatePower`, *Demolitionist* starting Blunderbuss, *Quartermaster* `+10% gold`) earned from campaign star milestones (18★, 36★, 54★) — keeping the "zero city building" ethos intact.
5. **Audio Polish**: Optional toggleable low-volume marching percussion bed + weapon-tier foley layering + victory crowd cheer noise burst using filtered Web Audio white noise buffers.
6. **High-Contrast Colorblind Assist**: Option in Settings/Title to add upward/downward chevron symbols (`▲`/`▼`) alongside blue/red gate colors.

### P2 — Tooling, QA & Deployment
1. **GitHub Actions CI (`.github/workflows/ci.yml`)**: Run `bun install --frozen-lockfile`, `npm test`, `npm run build`, and `node --check server.js` on every push/PR.
2. **Playwright E2E Suite**: Automated smoke test asserting 0 console errors, canvas frame rendering, Pure Mode Stage 1 / Stage 13 launch, Pause/Resume, and Armory `localStorage` persistence across reload.
3. **PWA Support**: Add `manifest.webmanifest` + minimal service worker caching static assets so mobile users can install Vertical Vanguard to their home screen and play offline.
4. **Cloud Run / Static Hosting Deploy**: The repo is already Cloud Run–ready (`server.js` honors `PORT` and `K_SERVICE`, `.gcloudignore` excludes `tests/`, `.git/`, etc.). Never add a `Dockerfile` unless the user explicitly wants one.
5. **Optional Leaderboard Backend**: If requested later, add an opt-in Pure Puzzle Mode / Daily Endless leaderboard backed by a minimal API (keep single-player fully functional offline with no login wall).

---

## 4. Suggested Prompt / Starting Command for Astra

Paste this when handing the repo to Astra:

> Clone `https://github.com/andenick/vertical-vanguard`, read `AGENTS.md`, `HANDOFF.md`, and `docs/ARCHITECTURE_AND_MATH.md` first, run `bun install && npm test && npm run build`, and then start executing the **P0** visual polish items from `HANDOFF.md` (guaranteed horizontal-FOV camera + badge clamping, per-tier 3D soldier weapon models & recoil/muzzle flash, arcing mortar/fireball projectiles, paired-gate shatter FX, boss phase notches, title squad framing, and `three` vendor chunk split) while keeping `npm test` at 28/28 passing and zero console/WebGL errors.
