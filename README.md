# Vertical Vanguard · The Thirteen Frontiers

[100-round Kaizen roadmap](docs/KAIZEN_100.md) · [Local field test](docs/FIELD_TEST.md) · [Version atlas](docs/VERSION_ATLAS.md) · [Research](docs/WEB_RESEARCH.md)

**Field test.** Blitz Campaign now offers +110 recruits from Storm Crossing (Stage 69) onward. The opening choice remains +75 in earlier stages and Endless. Pause and Results summarize army growth, losses and Volleys. Use `npm run --silent audit:blitz -- --full` to compare all five steering routes. The [March handoff](docs/MARCH_HANDOFF.md) describes the earlier release on main.

**Blitz** opens with 220 gunners and 306 marching enemies. Defeat 20 shield guards to rally 10 more soldiers. Up to 540 allies and 480 enemies can fight on screen. Choose **Classic** for the original pace. See the [Blitz playbook and Kaizen report](docs/BLITZ.md).

**Jump into the expansion** with **Stages → Explore new stages → 19**. See the [Kaizen plan and measured balance results](docs/KAIZEN.md).

A standalone 3D vertical-scrolling tactical lane battle and upgrade game inspired by *Total Battle*'s playable demo (*Demon Invasion / Diamond Island / Scout Post: Monster in Sight* and its viral two-lane bridge math-gate mode) — built with **zero city-building, zero wait timers, zero stamina, and zero paywalls**.

![Vertical Vanguard — Title Screen](docs/screenshots/title-desktop.png)

<p align="center">
  <img src="docs/screenshots/stage1-combat.png" alt="Stage 1 — Sunlit Cobblestone Town Combat" width="44%" />
  <img src="docs/screenshots/stage13-bridge.png" alt="Stage 13 — Ancient Stone Bridge Biome" width="44%" />
</p>

## Highlights

- **Pure Tactical Lane Shooter Loop** — Shoot wooden barrels topped with 3D reward silhouettes, flip crimson negative gates (`-5` to `-65`) into glowing cyan-blue reinforcements, choose binary `×2`/`×3`/`×4` vs. `+N` / `÷2` math gates across central stone bridge dividers, and kite approaching enemy packs.
- **118 campaign stages across 13 chapters**
  - **Act I (Stages 1–6) — Sunlit Cobblestone Town**: Barrels, weapon upgrades, red→blue gate flips, Bombardiers, Shieldbearers, and *Orc Warlord* bosses.
  - **Act II (Stages 7–12) — Dark Pine Forest Trail**: Staggered barrel runs, explosive powder keg chains, sliding gates, flanking runners, and *Crimson Juggernaut* bosses.
  - **Act III (Stages 13–18) — Ancient Stone Bridge**: Two-lane central dividers, `+1` gate staircases, neutral grey recruit clumps, *Inferno Bridge Demon ("Doomsday")*, and the *Siege Colossus* finale.
  - **Acts IV–XIII (Stages 19–118)** introduce 20 more hostile types across ten chapters. Use the field guide to study all 24 enemies and select any of 24 difficulty ranks.
  - Includes a **Pure Puzzle Mode** toggle in Stage Select to play any stage with zero Armory bonuses.
- **6-Tier Weapon Progression Ladder**: *Service Rifle* → *Rapid Carbine* → *Scatter Blunderbuss* → *Gatling Minigun* → *Arc Plasma Lance* (piercing cyan beams) → *Siege Mortar* (explosive AoE shells).
- **4 Multi-Phase Anti-Cheese Bosses**: Floor danger zones lock on telegraph start (rapidly jiggling left-right never cancels or resets an attack) and bosses march steadily toward the breach line.
- **Endless Gauntlet**: Cycling biomes with DPS-scaled waves and a **3-card roguelite perk draft** after every boss (`1` / `2` / `3` or click).
- **Instant Battle Armory**: 6 rank-5 upgrades funded strictly by battle gold and persisted in `localStorage` (`v1_vertical_vanguard_save`). No timers, no queues.
- **100% Procedural Assets & Offline-Safe**: All 3D models, dynamic canvas textures, VFX particles, inline SVG favicon, system font stacks, and rate-capped Web Audio SFX are generated in-browser with zero external asset requests.

## Controls

| Action | Keyboard | Mouse / Touch |
| :--- | :--- | :--- |
| Steer squad left / right | `A` / `D` or `←` / `→` | Direct Follow on touchscreens, Relative Drag on desktop (toggle on title screen) |
| Overdrive (2× Fire Rate + Shield) | `Space` | Bottom-right circular **VOLLEY** button |
| Pause / Resume | `Esc` | Top-right Pause icon |
| Pick Endless Perk Card | `1` / `2` / `3` | Click/tap card |

## Quick Start

```bash
bun install        # or: npm install
npm run dev        # Vite dev server at http://localhost:5173
npm test           # 279 tests including 118 clears in each pace
npm run audit:campaign  # Compare three Classic routes on the 100 expansion stages
npm run build      # TypeScript strict check + production bundle in dist/
npm start          # Node.js static server serving dist/ at http://localhost:8080
```

## Documentation Index (For Contributors & Astra Continuation)

| Document | Purpose |
| :--- | :--- |
| [`AGENTS.md`](AGENTS.md) | **Start here if you are an autonomous agent.** Non-negotiable architecture invariants, file/symbol map, `localStorage` schema, and verification commands. |
| [`HANDOFF.md`](HANDOFF.md) | V1 verified baseline, complete log of bugs found & learnings captured during build/playtest, known visual polish items, and prioritized P0/P1/P2 roadmap for Astra. |
| [`docs/RESEARCH_AND_GAME_DESIGN.md`](docs/RESEARCH_AND_GAME_DESIGN.md) | Full web research synthesis (*Total Battle*, *Last War: Survival*, *Arrow a Row*), verified HTTP-200 screenshot URLs, `r/TotalBattle` player tactics, and complete design tables (weapons, barrels, gates, enemies, bosses, 18 stages, perks, armory). |
| [`docs/ARCHITECTURE_AND_MATH.md`](docs/ARCHITECTURE_AND_MATH.md) | World coordinates, camera framing math, fixed-60 Hz simulation loop, swept collision proofs, DPS/gate-flip balance formulas, Endless scaling, instancing pools, and Web Audio rate-capping. |

## Project Structure

```text
src/
├── sim/        # Pure TypeScript fixed-60Hz headless simulation (zero DOM/Three/React)
├── data/       # 3 terrain types, 18 original stages and 100 generated frontier encounters
├── render/     # Three.js 3D renderer, instanced pools, dynamic CanvasTextures, VFX
├── audio/      # Rate-capped procedural Web Audio SFX synthesizer
├── input/      # Unified pointer drag, direct follow, and keyboard controller
├── ui/         # Minimal HUD, Title overlay, and native <dialog> modals
└── styles/     # Responsive Vanilla CSS (9:16 desktop frame, full-bleed mobile)
tests/          # Vitest unit, boss anti-cheese, and 118-stage Pure Mode solvability suites
```

## License

Unlicensed private/personal project under [`andenick/vertical-vanguard`](https://github.com/andenick/vertical-vanguard).
