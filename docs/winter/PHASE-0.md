# The Winter We Never Forgot — Phase 0

What was found before building, what was decided, and how each phase is judged. The finished module is described in [README.md](README.md).

## 1. Repository and architecture

| Item | Found |
|---|---|
| Base | `main` at `913e210`, in a new clone; work on `feature/winter-3d` |
| Kind of app | Static site, vanilla ES modules, no framework, no server; Vite 8 build; GitHub Pages under a relative base |
| Screens | One at a time through `show(make, id)` in `src/game/app.js`; heavy scenes are already loaded on demand |
| Language | Arabic only, right to left; there is no translation layer |
| Saves | `localStorage`: main save plus one document per season, each versioned, with a backup and a "future version" guard (`src/game/core/s2-store.js`) |
| Security policy | `connect-src 'none'`, `script-src 'self'`, `worker-src 'self'`, `img-src 'self' data: blob:` |
| Offline | A service worker precaches every emitted file; `scripts/verify-offline.mjs` fails the build if the list and `dist/` differ |
| Tests | Vitest with happy-dom, plus real-browser suites through `playwright-core` |
| Deployment | A GitHub workflow publishes `main`. Nothing here publishes |

## 2. Engine and rendering

The released game draws on 2D canvas and has no 3D layer, so nothing could be extended.

| Option | For | Against | Verdict |
|---|---|---|---|
| three.js | Small once tree-shaken, no `eval`, works under the policy, WebGL 2 everywhere supported | Physics and game systems are ours to write | **Chosen**, pinned to 0.187.0 |
| Babylon.js | More built in | Much larger download for an offline game | No |
| Unity / Godot web export | Full editor | Tens of MB, WebAssembly policy changes, separate save world | No |
| Raw WebGL | Smallest | Months of work for what three.js gives | No |

Consequence of `connect-src 'none'`: models cannot be fetched. They are sculpted by scripts in `scripts/winter/`, compressed with meshoptimizer and shipped as JavaScript modules. Surface detail is computed in shaders, so there are no textures and no photographs in the build. The policy is unchanged.

## 3. Asset inventory

| Asset | Source | Shipped |
|---|---|---|
| Ryan, Anji, Jojo, the dogs, both cars | Original sculpts made for this module | Yes |
| Streets of the three villages | OpenStreetMap, © OpenStreetMap contributors, ODbL; credited in the menu and on the map | Yes, simplified |
| Buildings, props, places | Original, generated | Yes |
| Sound and music | Synthesised in the browser, original | Yes |
| Personal photographs | — | **None.** A family photograph can be added by the player from their own device |

Cars and dogs follow the released game's descriptions.

## 4. Characters and story already told

- **Ryan**: buzz cut with faded sides, full beard, glasses, strong build. **Anji**: long brown hair, light eyes. Personalities follow the released game.
- **Snooki**: Ryan's white husky, amber eyes, navy collar with a round blue tag, calm. **Anji's husky**: named by the player, icy-blue eyes, rose collar, playful.
- **Zefiro**: Ryan's V8, in the colour the player chose in Season 3.
- **Kept from the released story**: it ends open. No ring, no date, no family scene, and the winter does not add one.

## 5. Baseline of the released game

Headless Edge on the development computer (Intel UHD graphics), before any change.

| View | Ready | Frame rate | Heap | Transferred |
|---|---|---|---|---|
| Desktop | 941 ms | 60.1 fps | 7 MB | 451 KB |
| Phone size 390×844, processor slowed 4× | 1,855 ms | 59.3 fps | — | — |

Existing DOM tests before any change: 2,256 passed, 0 failed.

## 6. Risks

| Risk | Answer |
|---|---|
| The 3D module slows the released game | Loaded only when its button is pressed; a browser test fails if the title screen fetches it |
| A player's progress is damaged | Its own storage keys; a test proves no other key is written |
| Something private ends up in public files | Homes and work places are invented. `check-privacy.mjs` searches source and build |
| Real events presented as fact | The mystery stays between fictional characters, Jojo gives no motive, and a test holds the list of forbidden subjects |
| Weak graphics chips | Three quality levels, automatic choice, and a governor that lowers resolution when frames run late |
| Larger offline download | About 2.2 MB compressed. **Every visitor's service worker downloads it**, including people who never open the winter |

## 7. Architecture

```text
title.js ── button ──> app.winter() ── import() ──> winter/index.js
                                                     │
   engine/   stage (renderer, quality, governor) · camera · input · sound · materials · collide
   world/    map · terrain · plan · cells (streaming) · buildings · props · sky · fireworks
   actors/   rig · human · dog · poses          vehicles/  drive (pure) · car-model · cockpit
   play/     core (the `g` object) · direct (scenes) · life · free · games · hunt · photo · trips · save
   story/    c0 … c5, one file per chapter      ui/        hud · menu · papers
```

- `drive.js`, `collide.js`, `map.js`, `save.js` and the rules in `games.js` need no screen, so they are tested without a browser.
- The world is divided into 160 m cells that are built and released around the player.
- The winter save belongs to the device, not to one playthrough, so starting a new garden game never discards it.

## 8. Phases and acceptance

| Phase | Accepted when |
|---|---|
| 0 Assessment | This document; baseline measured; existing tests pass |
| 1 Foundation | A person walks and drives in a real browser on all three quality levels without errors |
| 2 World | Every place can be reached by road from every other; the privacy check is clean |
| 3 Characters and vehicles | Both people, both dogs and both cars work in play; cars behave the same at any frame rate |
| 4 Story | All fourteen scenes run from start to end; the story-rule tests pass |
| 5 Season | Decorating, gifts, kitchen, market and New Year work and are saved |
| 6 Activities | At least five long-term activities can be started, finished and repeated |
| 7 Acceptance | All existing and new tests pass; the built site works under its real policy at desktop and phone sizes |

The owner's second brief added phases A to H (cars, Jojo, companion, phone, daily life, dreams, optional model, release checks). They are described in [LIVING-WORLD.md](LIVING-WORLD.md).

Publishing is not part of any phase. It needs the owner's separate approval.
