# What to learn from the different versions

**Research snapshot · 29 December 2026** · [Project history](VERSION_ATLAS.md) · [100 rounds](KAIZEN_100.md)

The interesting distinction is where the decision happens. A divided bridge asks the player to commit to a route. A street lined with weapons asks how long they can afford to aim away from the crowd. March can combine them. Put an inviting rescue on one shoulder, a dangerous shield wall on the other, and a weapon far enough ahead for a player to recover from either choice. Test that choice before adding a new enemy.

## Scope and confidence

The [Vertical Vanguard repository](https://github.com/andenick/vertical-vanguard) is the primary game. Its reachable source, side branch, local packages, hosted snapshots and actual mode combinations are catalogued in the [atlas](VERSION_ATLAS.md). This page covers the reference title named in the original handoff, plus other games that independently explore the same decisions. Products in the comparison table are separate games. The review used public web pages, store descriptions, patch notes and images. No commercial client was played. Account-specific events, regional tests, delisted builds and all ad variations cannot be exhaustively verified from these sources.

### Total Battle distribution and versions

| Evidence | What can be verified | Meaning for this game |
| --- | --- | --- |
| [Scorewarrior](https://scorewarrior.com/games) · [Browser game](https://totalbattle.com/) | The publisher links its fantasy strategy game to the web, Android and iOS. The web landing page describes multiplayer strategy. | Keep the playable battle one tap away. A large economy and alliance obligations would distract from steering. |
| [Web interface update](https://scorewarrior.theymes.com/hc/en/total-battle/articles/web-version-update-529) | Support describes a classic web layout and gradual rollout of a mobile-like interface with a wide city and map. Availability varies by account. | Our Classic and Blitz are changes to combat rules. Screen rotation should only change framing and input reach. See 04 and 13. |
| [Android](https://play.google.com/store/apps/details?id=com.totalbattle&hl=en_US) · [iPhone and iPad](https://apps.apple.com/us/app/total-battle-war-strategy/id1274132545) | The store names differ. Android shows “Strategy Games” and the US Apple page shows “War Strategy”. The publisher and linked product IDs connect them. The descriptions include kingdom management. | Treat the battle scenes below as interface references. The listings do not prove every install includes a particular encounter. |
| [Facebook migration notice](https://scorewarrior.theymes.com/hc/en/total-battle/articles/total-battle-has-left-facebook-528) | Support records retirement of that game surface on September 30, 2026, and continuation through browser, iPhone, iPad and Android. | A change of host can strand local progress. Prioritize player-controlled save transfer before changing origins. See 93–95. |
| [PC route](https://totalbattle.com/) · [Triumph account support](https://scorewarrior.theymes.com/hc/en/total-battle/articles/how-can-i-access-my-triumph-dawn-of-power-account-351) | The publisher’s /download/ route resolved to a Windows launcher. Support separately documents Triumph: Dawn of Power accounts, their own browser address and desktop client. No evidence of a distinct lane ruleset there. | Distinguish packaging, access and gameplay in every future release note. |
| [Army guide](https://scorewarrior.theymes.com/hc/en/total-battle/articles/types-of-troops-219) | Different troop classes have different strengths and traits. | Try a visible field role with a readable counter before adding another numerical tier. See 31–40. |

### Public Apple version history

The US listing exposed the following 25 builds in its version history. Each cell gives the full displayed suffix to append after the major version and a dot. The page is a rolling window. Its notes document product changes, with no reliable mapping from a build number to a specific advertising scene.

| Major | Visible suffixes, newest first | Relevant change in the visible notes |
| --- | --- | --- |
| 351 | 1.7389, 0.7156 | Both entries emphasize stability. |
| 350 | 4.6769, 1.6672, 0.6533 | Event optimizations and a possible fix for rebuilding the Eastern Wall and City Gate. |
| 349 | 10.6219, 9.6033, 8.5741, 6.5565, 5.5505, 4.5345, 2.5151, 0.4854 | Broad fixes. No specific new lane mode identified. |
| 348 | 0.4043 | Stability. |
| 347 | 3.3535, 1.3325, 0.3099 | The major update reports refreshed models, effects and textures for 15 heroes, with performance work. Compare legibility and performance together. |
| 346 | 11.2812, 9.2494, 7.2370, 4.2271, 2.2149, 1.2116, 0.2085 | The major update describes moderation, gameplay fixes and performance. |
| 345 | 2.1934 | Earliest entry shown in this response. |

### Four visual references checked directly

All four images were linked from the Apple listing and opened for this audit. The [earlier design notes](RESEARCH_AND_GAME_DESIGN.md) have a wider screenshot inventory. Marketing images establish composition and visible choices. They cannot establish spawn rates, enemy health, whether a gate can flip, or how frequently a stage appears. The labels Demon Raid, Demon Invasion, Diamond Island and Scout Post come from earlier notes. I could not independently establish that they are official interchangeable names or separate releases.

| Observed composition | Question for the player | Experiment |
| --- | --- | --- |
| [Divided bridge](https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/c9/2f/fc/c92ffcb1-62a3-c6a7-845f-90cec3650e3b/hordes_bridge_barrels_1242x2688_en_1.jpg/300x650bb.webp) shows recruits and opposing ranks on different sides of a stone wall. | Can I see the consequence before I choose a side? | 24, 25, 62 · Preview the fork, then time the last legal switch. |
| [Arithmetic bridge](https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/9b/f6/f0/9bf6f007-0830-bcee-010f-aa3c3e410818/hordes_bridge_barrels_1242x2688_en_3.jpg/300x650bb.webp) alternates barrel costs with growth gates. | Does the best lane change with my current army? | 23, 29 · Test a crossover between additive and percentage rewards. |
| [Town](https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/f6/19/d4/f619d426-63ea-dd6c-375a-af5b272bdee0/relevant_ios_try_01_1242x2688_copy.jpg/300x650bb.webp) places the weapon silhouette above a short number beside the densest fight. | Can I identify the upgrade during an explosion? | 14, 43, 74 · Test icon recognition and protect the foreground. |
| [Forest](https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/7b/8a/50/7b8a50d5-d7a0-5f54-44f4-9eac2afe57ab/relevant_ios_try_06_1242x2688_copy.jpg/300x650bb.webp) staggers pickups on opposite shoulders with small enemy groups in between. | Do I sweep across now or keep shooting ahead? | 28, 46, 63 · Compare mirrored paths with the same crowd budget. |

## Adjacent games and checks

| Source and evidence type | What the source actually describes | Original experiment |
| --- | --- | --- |
| Last War: Survival · [Android](https://play.google.com/store/apps/details?id=com.fun.lastwar.gp&hl=en_US) · [iOS](https://apps.apple.com/us/app/last-war-survival/id6448786147) | Lanes with obstacles, dodging waves and building a team within a larger strategy game. | 11–12 · Ask a new player to demonstrate steering, then to protect the army without help. |
| Operation Falcon / Frontline Breakthrough · [community guide](https://www.lastwartutorial.com/operation-falcon-frontline-breakthrough-wallkthrough-videos/) · [CodeCrush analysis](https://www.codecrush.asia/blog/last-war-survival-anatomy-of-an-addictive-game) | The guide recommends recruiting first, then aiming at barriers and collecting weapons. The analysis describes readable counts and successive choices. This is tactical commentary. | 09, 21, 42 · Evaluate whole routes, including the detour cost after a gate. Test the effect of delayed Volley separately. |
| [Last Z: Survival Shooter](https://play.google.com/store/apps/details?id=com.readygo.barrel.gp&hl=en_US) · publisher listing | Shooting and evasion are paired with shelter expansion. Some displayed reviewers describe a change of focus after the opening. Individual reviews cannot establish prevalence. | 51–58 · Mix short dodges with shot placement and keep combat central through the finale. |
| [Count Masters](https://play.google.com/store/apps/details?id=freeplay.crowdrun.com&hl=en_US) · publisher listing | Arithmetic gates, a visibly growing crowd, obstacles, mass clashes and a final opponent. | 06, 22, 26 · Make growth visible even after the formation fills. Test whether viewers can estimate its size. |
| [Mob Control](https://play.google.com/store/apps/details?id=com.vincentb.MobControl&hl=en_US) · publisher listing | Aiming through moving multipliers, deploying champions and special boss layouts. | 27, 45, 59 · Try a sliding rescue and a support role that changes which formation to attack. |
| [Arrow a Row](https://store.steampowered.com/app/2495980/Arrow_a_Row/) · [five publisher news items](https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=2495980&count=40) | Horizontal movement, alternative builds and continuing after the boss. Patches address health visibility, pause stats, enemy health, rewards, potion costs and a sword tradeoff. | 07, 47, 81–84 · Give players a useful pause report. Make successive runs produce distinct choices. |
| Those Games · [original](https://store.steampowered.com/app/2348100/) · [second](https://store.steampowered.com/app/2744230/) · [Extreme](https://store.steampowered.com/app/3246190/) · Steam descriptions | Minigame stages give way to score and time challenges. Extreme reworks existing challenges with revised visuals and mechanics. | 61–70, 86 · Build optional remixes with local goals. Keep normal clears, saves and unlocks intact. |

**Design boundary.** Build original encounters, artwork and cues. Preserve automatic firing, one-thumb play, fast retries, the slow frontline march, offline access and the existing no-purchase rule. Treat every idea here as a hypothesis until a player tries it.
