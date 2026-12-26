# Architecture & Mathematical Specification

Technical reference for **Vertical Vanguard**'s decoupled simulation, collision geometry, balancing formulas, 3D rendering pipeline, and Web Audio synthesis.

---

## 1. World Coordinate System & Camera Framing

- **Axis convention**: Right-handed Y-up (`+X` right, `+Y` up, `+Z` toward camera / bottom of screen, `-Z` forward down-lane toward horizon).
- **Fixed Lane Dimensions** (`src/sim/types.ts`):
  - `ROAD_HALF_WIDTH = 5.0` → total playable road span `x ∈ [-5.0, +5.0]` (`10.0` units wide).
  - `PLAYER_Z = 4.0` (squad anchor line).
  - `SPAWN_Z = -48.0` (gates, barrels, dividers, enemy packs enter from fog).
  - `FIRE_RANGE_Z = -32.0` (projectile despawn range).
  - `DESPAWN_Z = 9.0` (passed entities culled behind camera).
- **Camera** (`src/render/scene.ts`):
  - Position: `(attractX, 17.8 + bossPull * 0.55, 16.4 + bossPull)` where `bossPull = sim.boss ? 1.8 : 0` and `attractX = isTitle ? sin(t * 0.0005) * 1.2 : playerX * 0.08`.
  - Combat looks toward `(attractX * 0.35, 0.2, -5.6 - bossPull * 0.6)`. The title camera aims at Z = −3.4, with the idle squad drawn at Z = 0.5.
  - Each resize derives the vertical field of view from the aspect ratio using `vFov = max(48°, 2 atan(tan(30.5° / 2) / aspect))`. This keeps at least 30.5° of horizontal coverage on narrow phones.
  - The badge and health bar share an X position clamped to ±3.75. Steering and collision coordinates remain unchanged.

---

## 2. Deterministic Simulation Loop & State Machine

`App.tsx` drives `GameSim` using a classic fixed-timestep accumulator (`FIXED_DT = 1/60`s, raw `dt` clamped to `<= 0.05s` to survive tab switches without tunneling):

```text
rawDt = clamp((now - lastTime) / 1000, 0, 0.05)
accumulator += rawDt
while (accumulator >= FIXED_DT):
    sim.step(FIXED_DT)
    accumulator -= FIXED_DT
events = sim.consumeEvents()
renderer.processEvents(events)
sound.processEvents(events)
renderer.render(sim, rawDt, isTitleAttract)
```

### `SimStatus` Transitions
- `'idle'` → Title Screen live scenic attract backdrop (`sim.scrollDistance` advances gently; combat frozen).
- `'playing'` → Active fixed-60 Hz simulation.
- `'card_draft'` → Endless Mode boss killed; freezes simulation until `sim.pickEndlessPerk(id)` enqueues `wave + 1` and returns to `'playing'`.
- `'victory'` → Campaign boss killed; calculates 1–3 stars and gold reward.
- `'defeat'` → `soldiers <= 0`; awards consolation gold `round(kills * 1.5)`.

### `SimEvent` Discriminated Union
`shot` · `barrel_hit` · `barrel_break` · `gate_hit` · `gate_flip` · `gate_shatter` · `gate_trigger` · `enemy_hit` · `enemy_kill` · `explosion` · `squad_gain` · `squad_loss` · `weapon_upgrade` · `hero_spawn` · `boss_spawn` · `boss_telegraph` · `boss_impact` · `boss_kill` · `overdrive` · `victory` · `defeat`.

---

## 3. Core Mathematical Formulas

### Effective Squad Firepower (`src/sim/weapons.ts`)
Linear up to `40` troops so early math feels exact (`10` troops = `10×` fire), then logarithmic compression above `40` so `×3`/`×4` bridge multipliers feel thrilling without overflowing boss HP curves:

```text
N_eff(N) =
  N                                 if N <= 40
  40 + 25 * ln(1 + (N - 40) / 25)   if N > 40

DPS = N_eff(N) * D_weapon * (pellets + (twinVolley ? 1 : 0)) * R_weapon * fireRateMult * damageMult
```

To keep projectile instance count clean regardless of army size, `fireVolley()` emits at most `visualStreams = min(max(1, soldiers), 8)` parallel tracer columns and scales per-projectile damage & gatePower by `dmgScale = N_eff / visualStreams`, **preserving 100% exact DPS**.

### Dynamic Squad Width (`src/sim/formation.ts`)
```text
W_squad(N) = min(maxAllowedWidth, 0.7 + 0.34 * sqrt(clamp(N, 1, 64)))
```
Growing wider improves split-stream multi-lane coverage while increasing exposure to narrow gaps and boss attacks.

### Gate-Flip Budget Equation
Given firing range `Z_range = -32`, player anchor `Z_player = 4`, and scroll speed `v_z`:
```text
T_window = |Z_range - Z_player| / v_z   (≈ 5.5s – 6.5s)
ΔG_max   = floor(N_eff * R_weapon * fireRateMult * gatePower * T_window)
```
For a crimson gate starting at `-G_0` to be flippable to `+G_min`, stages are authored so `ΔG_max >= G_0 + G_min` along the optimal routing path (verified automatically by `tests/solvability.test.ts`).

### Swept Segment vs. AABB (`src/sim/collision.ts`)
Bullets move quickly toward `-Z` (`42–62 u/s`, i.e., `0.7–1.03 units/tick`). Rather than point sampling, `sweptSegmentIntersectsAABB` clips segment parameter `t ∈ [0, 1]` against the target's Z-slab `[minZ, maxZ]`, interpolates `x` across `[enterT, exitT]`, and checks X-interval overlap `[minX, maxX]`. Overlapping hits are sorted front-to-back (`b.hitZ - a.hitZ`, highest Z first) so pierce counts deduct accurately against the closest entity.

### Campaign Star & Gold Formula (`src/sim/engine.ts`)
- **3★**: `soldiers >= 10 && time <= parTimeSec`
- **2★**: `soldiers >= 4 || time <= parTimeSec * 1.3`
- **1★**: Stage cleared
- **Gold earned**: `round(baseGoldReward * (0.7 + stars * 0.25) + kills)`

### Endless Auto-Scaling (`src/sim/endless.ts`)
Each wave samples live squad `currentDps` (floored at `8`) to compute:
- `desiredTier = clamp(1 + floor((wave + 1) / 1.5), 1, 6)`
- `barrelBaseHp = round(max(8, safeDps * 0.28))`
- `gateFlipBudget = max(6, round(safeDps * 0.55))`
- `packHp = max(3, round(safeDps * 0.08 + wave * 1.6))`
- `bossHp = round(max(180, safeDps * (8.5 + min(6, wave * 0.6))))`
- `scrollSpeed = min(8.2, 5.8 + (wave - 1) * 0.25)`

---

## 4. 3D Rendering & Instancing Architecture

- **Renderer**: `THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })`, `pixelRatio <= 2`, `PCFSoftShadowMap` (`1024×1024` directional sun), `ACESFilmicToneMapping` (`exposure = 1.05`).
- **InstancedMesh Pools**:
  | Pool | Max Instances | Notes |
  | :--- | :---: | :--- |
  | `SquadModels` armor, trim, six weapons and muzzle flashes | `60` | Per-instance color encodes elite visual promotion (royal blue → silver → gold above 60 logical units) |
  | `enemyBodyPool` / `enemyHeadPool` / `enemyHpPool` | `220` | White flash on `hitFlash > 0.25`; grey neutral tint; orange bombardier; dark maroon shield |
  | `enemyShieldPool` | `80` | Front tower shield boxes attached only to `shield` units |
  | `bulletPool` | `360` | Tracer length scales with `hypot(vx, vz)`. Heading follows `atan2(vx, vz)` |
  | `VFXSystem.instanced` | `320` | Dynamic-draw-usage cube fragments with gravity + lifetime scale decay |
- **Combat visuals** (`src/render/squad.ts`, `src/render/attacks.ts` and `src/render/scene.ts`)
  - Non-hero `shot` events start recoil and a muzzle flash. Only the equipped weapon pool is visible.
  - Bombardier hazards capture launch coordinates. Boss attacks capture their origin on `boss_telegraph`. Shells and fireballs follow a linear trajectory plus a vertical offset of `4 h t (1 − t)`, where t is the fraction of the telegraph completed. Boulders roll down the locked lanes to `PLAYER_Z`.
  - `gate_shatter` carries the consumed sibling’s position, width and sign to the particle system. Each crossing still applies only one gate operation.
- **Dynamic Texture Caching (`src/render/gateTextures.ts`)**:
  - Gate textures keyed by `"${label}|p|m"`, barrel/squad badge textures keyed by `"${variant}|${text}"` — updated only when integer `Math.ceil(hp)` or `soldiers` changes.
  - LRU-style FIFO eviction keeps `gateTexCache <= 160` and `badgeTexCache <= 220`.
- **Biome Treadmill (`src/render/biomeProps.ts`)**:
  - `12` roadside rows spaced across `spanZ = 78` (`startZ = -60`) wrapped modulo `spanZ` using `sim.scrollDistance`. Bridge foam uses one 96-instance mesh. The Stage 18 fortress appears behind the campaign boss.

---

## 5. Procedural Web Audio (`src/audio/soundEngine.ts`)

Zero external MP3/OGG files. Uses short `OscillatorNode` + linear-attack / exponential-decay `GainNode` envelopes unlocked on the first user gesture:
- **Rate Caps** (prevents clipping/distortion when 100+ troops fire or hit rapidly):
  - `shot`: `55 ms` cooldown (~18 Hz max), pitched/shaped per weapon tier (Rifle triangle, Shotgun square, Minigun sawtooth, Plasma high sawtooth sweep, Mortar low triangle thump).
  - `barrel_hit`: `60 ms`, `gate_hit`: `55 ms` (pitch rises as gate approaches/crosses `0`), `enemy_hit`: `75 ms`.
- **Signature Events**: Ascending chord on `gate_flip`, triple arpeggio on `weapon_upgrade`, dual low sawtooth horn on `boss_spawn`, sub-bass dual oscillator boom on `explosion`, brass-style C-E-G-C fanfare on `victory`.

---

## 6. Headless Pure-Mode Solver (`tests/solvability.test.ts`)

Every campaign stage is evaluated by a greedy tactical bot sampling candidate X coordinates every `0.35` units across the currently accessible lane (respecting active bridge dividers):
- Applies `-5000` penalty inside active Bombardier mortars or locked boss telegraph zones (padded `0.75`).
- Applies `-1800` / `-2400` penalties before deeply negative gates/dividers, and strong positive attraction (`+450` to `+1200`) toward `mul`, `stat`, and positive `add` gates.
- Prioritizes weapon upgrades (`900`), hero barrels (`850`), fire-rate barrels (`520`), explosive kegs (`420`), and troop barrels (`340`) weighted by closeness.
- Triggers Overdrive whenever full and facing a boss or `>= 8` active enemies.
- **Invariant**: Any stage that cannot reach `status === 'victory'` under this conservative zero-Armory baseline fails CI immediately.
