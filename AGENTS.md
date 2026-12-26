# AGENTS.md — Operational Contract for Autonomous Agents (Astra Handoff)

This repository is **Vertical Vanguard**, a standalone 3D vertical-scrolling tactical lane battle game. Read this file and [`HANDOFF.md`](HANDOFF.md) before modifying code.

---

## 1. Non-Negotiable Architecture Invariants

1. **Strict Headless Simulation Boundary (`src/sim/`)**
   - Files under `src/sim/` MUST remain **100% pure TypeScript** with **zero** imports from `three`, `react`, `react-dom`, or browser DOM globals (except `try/catch` guarded `localStorage` inside `src/sim/armory.ts`).
   - Simulation runs at a deterministic fixed step `FIXED_DT = 1 / 60` (`src/sim/types.ts`).
   - Presentation (`src/render/`, `src/audio/`, `src/ui/`) reads immutable `SimSnapshot` objects (`sim.getSnapshot()`) and drains `SimEvent[]` (`sim.consumeEvents()`). Never mutate `GameSim` entity arrays from React or Three.js.

2. **Automated Solvability Gate (Mandatory on Any Balance Edit)**
   - After editing `src/sim/*` or `src/data/stages.ts`, **always** run `npm test` (`npx vitest run`).
   - All **28/28 tests** must pass — including `tests/solvability.test.ts`, which proves **18/18 campaign stages** are winnable in **Pure Puzzle Mode (0 Armory upgrades)** and confirms Endless Gauntlet reaches `card_draft` and resumes Wave 2 cleanly.

3. **Core Anti-Cheese & Gameplay Guarantees**
   - **Paired-Gate Mutual Exclusion**: Side-by-side gates share a `pairId`. Crossing one gate atomically marks every sibling with the same `pairId` as `consumed = true` in the same simulation tick (`src/sim/engine.ts`).
   - **Swept Projectile Collision**: Bullets test the full Z-segment `prevZ → z` against entity AABBs (`sweptSegmentIntersectsAABB` in `src/sim/collision.ts`) so high-RPM Gatling/Plasma rounds never tunnel through thin `0.7`-deep gates.
   - **Stone Divider Lane Clamping**: While a divider overlaps `PLAYER_Z` (`zStart <= PLAYER_Z + 1.2 && zEnd >= PLAYER_Z - 1.2`), `clampPlayerX` (`src/sim/formation.ts`) locks the squad strictly onto whichever side of `divider.x` it entered.
   - **Boss Anti-Cheese**: Boss attacks lock `lockedZones` on entry into `'telegraph'` (`src/sim/bosses.ts`). Horizontal player steering during `'telegraph'` or `'execute'` MUST NEVER cancel attacks, reset `stateTimer`, or drag locked danger zones. Bosses march relentlessly toward `breachZ`.

4. **60 FPS Pooling & Audio Safety**
   - Keep Three.js `InstancedMesh` pools pre-allocated in `src/render/scene.ts` (`MAX_RENDERED_SOLDIERS = 60`, enemies `220`, shields `80`, HP bars `220`, projectiles `360`, VFX particles `320` in `src/render/vfx.ts`).
   - Keep `CanvasTexture` caches in `src/render/gateTextures.ts` bounded (`gateTexCache <= 160`, `badgeTexCache <= 220`) to prevent GPU memory growth.
   - Keep Web Audio triggers rate-capped in `src/audio/soundEngine.ts` (shot `>= 55ms`, barrel hit `>= 60ms`, gate hit `>= 55ms`, enemy hit `>= 75ms`) so large squads never clip speakers.

5. **Zero City-Building / Zero Bloat Product Rule**
   - Do NOT add base building, construction queues, real-time wait timers, energy/stamina caps, alliance chores, login walls, or gacha/microtransaction mechanics. Progression stays instant (gold earned in battle → instant Armory upgrades).

6. **Modern Web UI & Zero-External-Asset Hygiene**
   - Modals MUST use the native `<dialog>` wrapper [`src/ui/ModalDialog.tsx`](src/ui/ModalDialog.tsx) opened via `showModal()`, with `closedby="any"` (dismissible) or `closedby="none"` (mandatory Result / Card Draft), `aria-labelledby` pointing at a visible `<h1>`, visible close button on dismissible modals, `dialog.returnValue = ''` reset on close, `dialog[open]` scoped display, and `overscroll-behavior: contain` on both `dialog:modal` and `dialog::backdrop`.
   - Do NOT add redundant `role="dialog"`, `aria-modal`, manual focus traps, or `overflow: hidden` on `html`/`body`.
   - Keep inline SVG favicon + offline system font stacks (`index.html`, `src/styles/app.css`) so the app produces **0 console/network errors** even offline or in sandboxed headless browsers.
   - Keep all visible UI copy strictly in-world (no tech-stack callouts like "Three.js", "React", "Vite", "WebGL", or "Node.js").
   - Every button must preserve `:hover`, `:active` (`scale(0.97)`), `:focus-visible` (`outline: 2px solid #ffe07d`), and `@media (prefers-reduced-motion: reduce)` handling.

7. **Production Runtime Contract**
   - `server.js` uses built-in Node.js `http`/`fs`/`path` (not `Bun.serve`).
   - Listens on `Number(process.env.PORT) || 8080`, binds `0.0.0.0` when `process.env.K_SERVICE` is set and `127.0.0.1` locally.
   - No `Dockerfile` unless explicitly requested.

---

## 2. File-by-File Map

| Path | Key Exports / Responsibilities |
| :--- | :--- |
| `package.json` | Package `vertical-vanguard`; scripts `dev`, `build` (`tsc --noEmit && vite build`), `preview`, `start` (`node server.js`), `test` (`vitest run`). |
| `index.html` | Meta description, theme color `#191612`, inline SVG shield favicon, `#root` mount. |
| `server.js` | Static HTTP server for `dist/` with MIME map, path traversal guard, SPA fallback, `X-Content-Type-Options: nosniff`. |
| `src/sim/types.ts` | World constants (`ROAD_HALF_WIDTH = 5.0`, `PLAYER_Z = 4.0`, `SPAWN_Z = -48.0`, `FIRE_RANGE_Z = -32.0`, `DESPAWN_Z = 9.0`, `FIXED_DT = 1/60`, `BASE_SOLDIER_HP = 20`, `MAX_RENDERED_SOLDIERS = 60`, `OVERDRIVE_CHARGE_MAX = 100`, `OVERDRIVE_DURATION = 3.2`), entity interfaces, `SimEvent`, `SimSnapshot`, `StageConfig`, `ArmoryState`, `EndlessPerk`. |
| `src/sim/weapons.ts` | `WEAPON_SPECS` (6 tiers), `effectiveSquadCount(n)`, `computeSquadDps(...)`. |
| `src/sim/formation.ts` | `computeSquadWidth`, `getActiveDivider`, `clampPlayerX`, `computeFormationOffsets` (with silver/gold visual promotion above 60 units). |
| `src/sim/collision.ts` | `sweptSegmentIntersectsAABB`, `collectProjectileHits` (front-to-back sort by highest `hitZ`). |
| `src/sim/bosses.ts` | `createBoss`, `lockAttackZones` (internal), `isPointInBossZone`, `stepBoss` (4 bosses: `orc_warlord`, `crimson_juggernaut`, `inferno_demon`, `siege_colossus`). |
| `src/sim/armory.ts` | `SAVE_STORAGE_KEY = 'v1_vertical_vanguard_save'`, `UPGRADE_COSTS = [60, 140, 260, 440, 700]`, `MAX_UPGRADE_RANK = 5`, `ARMORY_UPGRADE_DEFS`, `purchaseUpgrade`, `getArmoryModifiers`, `loadArmoryState`, `saveArmoryState`. |
| `src/sim/endless.ts` | `ENDLESS_PERKS` (8 cards), `rollEndlessPerks` (deterministic LCG seed), `getEndlessBiome`, `generateEndlessWave`. |
| `src/sim/engine.ts` | `GameSim`, `formatGateLabel`, `formatBarrelLabel`. Fixed-tick simulation, timeline spawner, explosive keg chain blasts, Bombardier mortars, Overdrive, star calculation, Endless perk draft trigger. |
| `src/data/biomes.ts` | `BIOME_PALETTES` for `town`, `forest`, `bridge`. |
| `src/data/stages.ts` | `CAMPAIGN_STAGES` (18 stages across Acts I–III), `getStageById`. |
| `src/render/gateTextures.ts` | `createRoadTexture`, `getGateTexture`, `getBarrelTexture`, `getNumberBadgeTexture`, `clearTextureCaches`. |
| `src/render/models.ts` | `buildRewardIconMesh`, `buildHeroChampionMesh`, `buildBossRig`. |
| `src/render/biomeProps.ts` | `BiomePropManager` — infinite 12-row treadmill recycler (`town` cottages/trees, `forest` pines, `bridge` columns/hedges/parapets/water). |
| `src/render/vfx.ts` | `VFXSystem` — instanced particles, expanding rings, scrolling explosion scorch decals, cyan upgrade auras. |
| `src/render/scene.ts` | `BattleRenderer` — Three.js renderer (`ACESFilmicToneMapping`, `PCFSoftShadowMap`), camera framing, instanced pools, barrel/gate/divider/hazard/boss sync, floating callouts emitter, `dispose()`. |
| `src/audio/soundEngine.ts` | `SoundEngine` — unlock on gesture, mute toggle, rate-capped Web Audio oscillator SFX. |
| `src/input/controller.ts` | `InputController` — Pointer Events relative drag / direct follow + `A`/`D`/`ArrowLeft`/`ArrowRight`/`Space`/`Escape`. |
| `src/ui/ModalDialog.tsx` | Native `<dialog>` wrapper with Safari light-dismiss fallback. |
| `src/ui/HUD.tsx` | Top-left stage/weapon/squad chips, top-center horned-skull threat/boss bar, mute/pause buttons, bottom-right radial Overdrive button. |
| `src/ui/TitleScreen.tsx` | Live-backdrop title overlay, gold/stars pills, Play / Stages / Endless / Armory / control-mode toggle. |
| `src/ui/StageSelectModal.tsx` | 3-act 18-stage grid with star ratings + `Pure Puzzle Mode` toggle. |
| `src/ui/ArmoryModal.tsx` | 1-screen instant upgrade panel (6 stats × 5 ranks). |
| `src/ui/ResultModal.tsx` | Victory/defeat summary, 1–3 stars, stats grid, instant Next/Retry/Armory/Menu. |
| `src/ui/CardDraftModal.tsx` | 3-card Endless perk draft with `1`/`2`/`3` keyboard shortcuts. |
| `src/ui/PauseModal.tsx` | Resume / Restart / Stages / Main Menu. |
| `src/App.tsx` | Root orchestrator binding `GameSim`, `BattleRenderer`, `SoundEngine`, `InputController`, `requestAnimationFrame` accumulator loop, `localStorage` persistence, and title attract backdrop. |
| `src/styles/app.css` | Vanilla CSS medieval-tactical design system (`9:16` centered desktop frame with side plaques, full-bleed `100dvh` mobile). |
| `tests/sim.test.ts` | 6 unit tests (swept collision, gate flipping, paired-gate exclusion, divider clamping, explosive kegs, armory purchase). |
| `tests/bosses.test.ts` | 3 anti-cheese boss tests (jiggle invariance, dodge vs. hit, zero-DPS breach). |
| `tests/solvability.test.ts` | 19 integration tests (18/18 Pure Mode stage clears + Endless wave 1→2 perk draft). |

---

## 3. `localStorage` Persistence Schema (`v1_vertical_vanguard_save`)

```json
{
  "gold": 0,
  "stageStars": { "1": 3 },
  "highestUnlocked": 2,
  "endlessBestWave": 0,
  "endlessBestKills": 0,
  "upgrades": {
    "startSquad": 0,
    "damage": 0,
    "fireRate": 0,
    "gatePower": 0,
    "barrelBreaker": 0,
    "armor": 0
  },
  "muted": false,
  "controlMode": "drag"
}
```

- Loaded defensively via `loadArmoryState()` (`src/sim/armory.ts`), clamping upgrade ranks to `[0, 5]`, `highestUnlocked` to `[1, 18]`, and defaulting invalid JSON cleanly.

---

## 4. Standard Verification Workflow

```bash
npm test                     # Must pass 28/28
npm run build                # Runs tsc --noEmit && vite build (exit 0)
node --check server.js       # Syntax check on static production server
```

When changing visuals or UI, also verify in a real browser at both **desktop (`1280×800`)** and **mobile portrait (`390×844`)** checking: Title Screen, Stage Select (`#btn-stage-select`), Armory (`#btn-armory`), Stage 1 active combat (`#btn-play-campaign`), Stage 13 bridge biome (`#toggle-pure-mode` → `#btn-stage-13`), Endless (`#btn-endless`), and Pause/Resume (`#btn-pause` → `#btn-resume`). Confirm **0 console/page/WebGL errors**.
