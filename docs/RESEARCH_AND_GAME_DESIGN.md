# Research & Game Design Document

This document preserves the web research, verified screenshot URLs, player-community analysis, and full game design specification behind **Vertical Vanguard**.

---

## 1. Genre Research Synthesis

### Two Flavors of *Total Battle*'s Demo
Investigation of *Total Battle: Strategy Games* (by Scorewarrior) store listings, player strategy threads (`r/TotalBattle`), *Last War: Survival* game-design teardowns, and *Arrow a Row* (Steam standalone indie recreation) revealed two closely related flavors of the viral minigame:

1. **In-Game Barrel & Gate Shooter** (*Demon Raid / Diamond Island / Scout Post: Monster in Sight*): Royal-blue riflemen in tight rows march up cobblestone town streets and forest dirt roads, firing straight upward at oak barrels stamped with hit counts (`6`, `10`, `16`, `60`) topped with 3D weapon icons, flipping red negative gates (`-5`, `-30`, `-50`) into positive blue reinforcements, and defeating red raider hordes + towering Orc/Demon bosses.
2. **Bridge Math-Gate Horde Runner** (Google Play & App Store hero creatives): A two-lane white stone bridge split by a central stone divider forcing rapid binary math decisions (`x2`/`x4`/`x15`/`+100` vs. `-69`/`÷7`), wooden barrels, neutral grey recruit clumps (`+30`), and massive army clashes.

**Vertical Vanguard** unifies both flavors seamlessly across a 3-act campaign (Act I Town Street, Act II Forest Trail, Act III Ancient Stone Bridge) with **zero city-building, zero energy timers, and zero pay-to-win mechanics**.

### What Players Actually Love (from `r/TotalBattle` analysis)
- **Shoot-to-Flip Negative Gates**: Shooting a crimson `-30` or `-50` gate ticks it up per bullet hit until it flashes bright blue (`+1 → +50`). Estimating whether your current DPS can flip it before contact is the signature thrill.
- **"Every Shot Counts" Barrel Priority**: A closer barrel might demand `30` shots for `+1` soldier, while a deeper barrel demands `10` shots for `+2` soldiers or a faster weapon. Routing order creates dramatic snowballs.
- **Split-Stream Positioning**: Straddling the seam between an enemy pack and a barrel column splits your squad's firing stream so half kills enemies while half cracks a weapon barrel.
- **Enemy Aggro Kiting**: Because enemy packs gently steer toward the player's horizontal X position, skilled players lure monsters left, dart right to shatter a barrel, then pull the pack back.
- **What We Explicitly Fixed**:
  - *No City-Building Bait-and-Switch*: Instant `NEXT STAGE`, `RETRY`, and 1-screen `BATTLE ARMORY`.
  - *No Doomsday Jiggle Cheese*: In *Total Battle*, players could defeat the Doomsday boss with 1 soldier by rapidly sweeping left-right to reset the boss's attack animation. In **Vertical Vanguard**, boss telegraphs lock world-space floor zones immediately and bosses advance continuously toward `breachZ`.
  - *No 10-Level Cliff*: 18 handcrafted puzzle-action stages + endless roguelite gauntlet with 3-card drafts.

### Competitor Benchmarks
- ***Last War: Survival* (*Frontline Breakthrough*)**: CodeCrush teardown (`https://www.codecrush.asia/blog/last-war-survival-anatomy-of-an-addictive-game`) highlights why the loop hooks instantaneously: zero learning curve (1-axis swipe), visible numeric HP allowing instant mental math, constant micro-decisions every ~2 seconds, dramatic snowball growth, and a boss climax inside 60 seconds.
- ***Arrow a Row* (Steam app `2495980`)**: Proves a standalone pure-gameplay version without 4X base building earns "Overwhelmingly Positive" player sentiment (pair choice banners + boss progress indicator + crisp upgrades).

---

## 2. Verified Reference Screenshots (All HTTP 200)

All URLs below were fetched and visually inspected via live browser session and verified `HTTP 200` with `curl`:

| Source | Visual & Design Notes Extracted | Verified Direct Image URL |
| :--- | :--- | :--- |
| **Total Battle — App Store In-Game Shot 1** (*Town Street*) | Top-center orange-red bar (`150`) with horned skull emblem; ~14 blue soldiers in 2×5+ rows with green frontline HP bar; oak barrel (`6`) with gun silhouette on top; fiery explosion + cyan energy beam; dense red horde + yellow-green armored Orc Warlord. | https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/f6/19/d4/f619d426-63ea-dd6c-375a-af5b272bdee0/relevant_ios_try_01_1242x2688_copy.jpg/600x1300bb.webp |
| **Total Battle — App Store In-Game Shot 2** (*Forest Road*) | Top bar (`142`); 2×4 blue riflemen firing golden tracer streaks up a dark-pine dirt trail; staggered wooden barrels (`10`, `16`, `60`, `60`) topped with dark 3D weapon icons; red raider clusters with mini red HP bars. | https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/7b/8a/50/7b8a50d5-d7a0-5f54-44f4-9eac2afe57ab/relevant_ios_try_06_1242x2688_copy.jpg/600x1300bb.webp |
| **Total Battle — Play Store Shot 1** (*Stone Bridge*) | Off-white square-tiled bridge flanked by hedges/ruins; continuous left staircase of blue `+1` gates; right column of yellow `+33` barrels; crimson `-69` / `-375` gates; red horde + giant red boss. | https://play-lh.googleusercontent.com/phdgm3CT7ObgGUrNyZe1LIRIyMwN7GyNVWp9zbr3agHuBVYkdM1jppXUYV8ck0xTKW37VaNi11rneTbwRFrBwQ=w2560-h1440-rw |
| **Total Battle — Play Store Shot 2** (*Upgrade Aura*) | Blue riflemen inside a glowing cyan triple-chevron `+50` ring; `+1` gate column vs. `+33` barrels; armored Orc boss behind horde. | https://play-lh.googleusercontent.com/0p_U8-RiVpyJBOLSwhJesOMNoFecEIyJ5bvSJdH_H18xopF5OssY36yw8aYwEC9yugBqPHESSs4uHwiP7YDP=w2560-h1440-rw |
| **Total Battle — Play Store Shot 3** (*Boss Close-Up*) | 7 blue riflemen unloading golden tracers into yellow-green armored Orc Warlord (`500` red HP bar, spiked pauldrons, shield, back war-banner). | https://play-lh.googleusercontent.com/CXxHj_oPKY1JiVvdRl_YTupV4DsFZNw0tEzZxwHvhQV-_YLJ-Sn1a1oVlvFODBWfJWndKnymj2JZWNLS6WT1ZZs=w2560-h1440-rw |
| **Total Battle — Play Store Shot 6** (*Demon Bridge*) | Giant horned Fire Demon ("Doomsday" archetype) wielding blazing axe and orb on gothic stone bridge over blue water. | https://play-lh.googleusercontent.com/eBLswdEy3rVkumi2wo7F82XtJ-bnaxxmhQJmqcQl22NrIkzK4bDad_CtWW1tGvZ2sFMEJYzlee5Lxy40Wtm5GA=w2560-h1440-rw |
| **Total Battle — App Store Bridge Shot 1** | Two-lane stone bridge with central divider, `10` blue squad choosing grey `+30` neutral clump / `x6` gate vs. red `9`/`55` clumps & `69`/`80` barrels. | https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/c9/2f/fc/c92ffcb1-62a3-c6a7-845f-90cec3650e3b/hordes_bridge_barrels_1242x2688_en_1.jpg/600x1300bb.webp |
| **Total Battle — App Store Bridge Shot 3** | `10` blue squad facing `x4` vs `20` barrel, then `50` vs `x2`, then `+100` vs `x15` gates before red clumps. | https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/9b/f6/f0/9bf6f007-0830-bcee-010f-aa3c3e410818/hordes_bridge_barrels_1242x2688_en_3.jpg/600x1300bb.webp |
| **Last War: Survival** (*CodeCrush Teardown*) | Narrow 4-lane highway divider runner with top `120` skull bar, cyan `+1` gate, side oak barrels (`1`, `10`, `20`). | https://www.codecrush.asia/blog/last-war-survival/minigame-lane-runner.png |
| **Arrow a Row** (*Steam Store*) | Low-poly green forest corridor, overhead player HP, paired wooden choice banners (`Sword Cooldown -15%` vs `Arrow Damage +3`). | https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2495980/ss_91697d8ad3243b6b5cd51c40910eb25c5e99c826.1920x1080.jpg?t=1692526835 |

### Visual Grammar Summary
- **Camera**: Steep ~50–60° pitch looking down the Z-axis in portrait (`9:16`).
- **Color Coding**: Royal Cobalt Blue (player/buffs/positive gates), Crimson Red (enemies/penalties/negative gates), Warm Oak & Gold (barrels/tracers/explosions/UI brass trim), Dark Green foliage framing neutral tan/grey roads.
- **HUD Restraint**: Single top-center red-orange threat/boss bar anchored by a horned skull medallion; crisp green squad HP bar directly in front of the player formation; mini red bars above damaged/armored enemies.

---

## 3. Complete Entity & Progression Tables

### A. 6-Tier Weapon Ladder (`src/sim/weapons.ts`)

| Tier | Name | Fire Rate | Dmg / Pellet | Pellets | Spread X | Pierce | Splash R | Projectile Speed | Color |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | Service Rifle | 2.6/s | 1.00 | 1 | 0.00 | 1 | 0 | 46 | `#ffcf4a` |
| 2 | Rapid Carbine | 4.3/s | 1.00 | 1 | 0.00 | 1 | 0 | 50 | `#ffbe33` |
| 3 | Scatter Blunderbuss | 2.3/s | 0.92 | 3 | 0.14 | 1 | 0 | 44 | `#ff9e2c` |
| 4 | Gatling Minigun | 7.4/s | 0.85 | 1 | 0.04 | 1 | 0 | 56 | `#ffd84d` |
| 5 | Arc Plasma Lance | 3.1/s | 1.65 | 1 | 0.00 | 3 | 0 | 62 | `#35e0ff` |
| 6 | Siege Mortar | 1.9/s | 3.20 | 1 | 0.00 | 1 | 2.3 | 42 | `#ff6229` |

*(If a player breaks a weapon barrel at or below their current tier, they instead gain `damageMult *= 1.18`.)*

### B. Destructible Barrels (`BarrelReward`)
- `soldiers`: Blue armored figurine(s) perched on oak barrel; grants `+N` troops.
- `weapon`: Metallic firearm silhouette perched on barrel; upgrades tier or `+18%` damage.
- `fireRate`: Gold twin chevron icon; multiplies `fireRateMult` by `1 + bonus`.
- `explosive`: Crimson powder keg with hazard flame; detonates on break damaging nearby enemies (`100%`), adjacent barrels (`55%`), nearby shootable gates (`+6` ticks!), and boss (`85%`). On player contact, explodes and deals `18` squad damage.
- `hero`: Rare gold-trimmed barrel with red-plumed helm; spawns gilded Hero Champion firing piercing `4.5 * damageMult` cyan bolts every `0.72s`, grants `+3` soldiers and `+power * 10%` squad damage.

### C. Math Gates (`GateEntity`)
- `add` (`shootable: true|false`): Adds/subtracts soldiers. When shootable, each bullet ticks `value` upward toward blue (`+gatePower`). Crossing `>= 0` emits `gate_flip` (+6 Overdrive charge & chime).
- `mul` (`×2`, `×3`, `×4`): Multiplies squad count.
- `div` (`÷2`): Divides squad count (minimum 1 survivor).
- `stat`: Modifies `fireRate`, `damage`, `pierce`, or `gatePower`.
- `slideAmp` / `slideFreq`: Sinusoidal horizontal oscillation for mid/late stages.

### D. Enemy Archetypes (`EnemyKind`)
| Kind | Visual | Behavior | Default Speed Mult |
| :--- | :--- | :--- | :---: |
| `raider` | Crimson armor | Standard melee horde; gently steers toward player X (`1.35 u/s`) | `1.08×` scroll |
| `shield` | Dark maroon + tower shield | High HP frontliner (`1.25×` scale) with visible red HP bar | `0.85×` scroll |
| `runner` | Bright red hunched | Fast flanker (`2.1 u/s` steer) punishing side tunnel vision | `1.48×` scroll |
| `bombardier` | Orange-brown pack | Stops/marches while lobbing telegraphed circular mortars (`1.55` R, `1.15s` warning, `20` dmg) | `0.92×` scroll |
| `neutral` | Slate-grey clump | No steering, ignores bullets; joins blue squad on contact (`+value` soldiers) | `1.08×` scroll |

### E. 4 Multi-Phase Bosses (`src/sim/bosses.ts`)
- Phases: `1` (`>65% HP`), `2` (`32–65% HP`), `3` (`≤32% HP`).
- **`orc_warlord`**: Heavy lane cleave (`3.9–4.4u` wide) + every 3rd cycle raises shield (`0.55×` dmg taken for `2.6s`) and spawns 2 side barrels (`+4 soldiers`, `+12% ROF`).
- **`crimson_juggernaut`**: Full-lane bull charge locked onto closest lane center (`-3.3`, `0`, `+3.3`).
- **`inferno_demon`**: Alternates triple ground-telegraphed fireball circles and full-road flame walls leaving one `2.9–3.2u` safe lane gap.
- **`siege_colossus`**: Twin rolling boulder lanes leaving 1 open lane + periodic armored shield/runner/barrel summons.

### F. 18 Handcrafted Campaign Stages (`src/data/stages.ts`)
- **Act I — Sunlit Cobblestone Town** (`town`):
  1. *Village Gates* (HP 260) · 2. *Market Crossfire* (HP 340) · 3. *Orc Vanguard* (HP 520, **Act Boss**) · 4. *Cobble Ambush* (HP 590) · 5. *Twin Alley* (HP 680) · 6. *Siege of Oakhaven* (HP 820)
- **Act II — Dark Pine Forest Trail** (`forest`):
  7. *Timber Trail* (HP 780) · 8. *Powder Keg Pass* (HP 920) · 9. *Crimson Charge* (HP 1120, **Act Boss**) · 10. *Ambush Hollow* (HP 1260) · 11. *Gatling Run* (HP 1480) · 12. *Forest Citadel* (HP 1750)
- **Act III — Ancient Stone Bridge** (`bridge`):
  13. *Twin Span* (HP 1850) · 14. *Staircase of Steel* (HP 2100) · 15. *Doomsday Crossing* (HP 2650, **Act Boss**) · 16. *Math of War* (HP 2950) · 17. *Grand Phalanx* (HP 3400) · 18. *Colossus of the Abyss* (HP 4200, **Finale**)

### G. 8 Endless Gauntlet Perk Cards (`src/sim/endless.ts`)
`Twin Volley` (`+1 SHOT`, non-stacking) · `Gate Breaker` (`+2 GATE`) · `Piercing Steel` (`+1 PIERCE`) · `Powder Rounds` (`AOE BLAST`, non-stacking) · `Veteran Reinforcements` (`+15 TROOPS`) · `Rapid Loader` (`+30% ROF`) · `Barrel Breaker` (`+50% BRL`) · `Bastion Plating` (`+25% HP` + 8s shield).

### H. 6 Instant Battle Armory Upgrades (`src/sim/armory.ts`)
Costs per rank (1→5): `60 / 140 / 260 / 440 / 700` gold.
- `startSquad` (`+1` soldier/rank) · `damage` (`+10%`/rank) · `fireRate` (`+8%`/rank) · `gatePower` (`+0.4`/rank per hit) · `barrelBreaker` (`+15%`/rank vs. barrels) · `armor` (`+15%`/rank frontline HP).
