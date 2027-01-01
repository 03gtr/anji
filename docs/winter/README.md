# الشتاء اللي ما نسيناه — The Winter We Never Forgot

A 3D story inside Secret Garden, and what the first button of the title screen opens: its opening the first time, afterwards the chapter that comes next (`core/winter-glance.js` reads that from the save without fetching the winter). The stories from before it are unchanged and wait in «الحچايات السابقة» (`ui/archive.js`), with their own saves. The winter's code is fetched when it is opened. The assessment behind it is in [PHASE-0.md](PHASE-0.md); the design of the living world and its trade-offs are in [LIVING-WORLD.md](LIVING-WORLD.md).

## What is in it

| Part | Contents |
|---|---|
| World | القوش, الشرفية and تلسقف on real streets, with the road between them; day and night, cloud, rain, light snow and story snow |
| People and dogs | Ryan and Anji, either one playable, together or alone; Snooki and Anji's husky follow, sit, lie down, fetch and learn tricks |
| Cars | Zefiro (V8), a GT-R, a mid-engined Lamborghini, a RAV4, a Hilux and a Navara in a garage to walk through, plus Anji's own car. Each has its own handling, sound, colours and driver's seat |
| Story | Seventeen scenes: a prologue, four chapters of the Jojo mystery, the feast and New Year on the lookout, then three January scenes in which Anji finds out how the stories travelled |
| After it | «ساعة المي»: three stories, twelve missions with a side for each of the two, a race and eight things to find ([SECOND-WINTER.md](SECOND-WINTER.md)) |
| Together, two devices | «سوة»: sixteen missions in four arcs that take both of them at once, a drift track in three ways, four booths ([CO-OP.md](CO-OP.md)) |
| Where one is | One list of every mission with its state, step, place and reason when shut; a log of what is over; a telephone in the corner; leaving, giving up, playing again; one's own car called ([MISSIONS.md](MISSIONS.md)) |
| Every day | A calendar, hours for work, food, rest and sleep, together or apart. Needs never punish and can be switched off |
| Phone | The whole screen: the story's letters and calls, notes, memories, places, one optional browser reminder. Nobody answers in Ryan's or Anji's name: real words travel only between the two devices, once they are paired ([TOGETHER.md](TOGETHER.md)) |
| Ryan's help | Three steps, from a nudge to doing it together. Nothing is solved without her saying so |
| Dreams | Seven, each a place of its own; she can wake at any moment |
| By itself | Salam's van at the roadside, the dogs' finds, places that remember |
| Season | Decorating the house, gifts, the winter kitchen, the market, eighteen hidden baubles |
| To play again | Driving trials with medals, the coffee delivery, road trips with stops, fetch, dog training, photography, cooking, the four-step bell hunt |
| Journal | Chapters, clues, memories, places, photographs, activities and the player's own notes |

## Decisions worth knowing

- **Invented homes.** The homes and work places are fiction and stand on invented plots.
- **Real streets, shorter road.** Streets come from OpenStreetMap. The open road between villages is shortened so that a drive takes minutes.
- **The meeting in الشرفية** leaves how they met untold, on purpose.
- **Jojo** admits he "was not accurate". He gives no motive, and Anji is never pushed to accept a reading.
- **Anji's car** has no fixed colour: the player chooses it.
- **The family photograph** is not shipped. The player can add it from their device; it stays in that browser.
- **Two heroes, one story** ([TWO-HEROES.md](TWO-HEROES.md)). Every chapter has a side that is his and a side that is hers, each with its own goals, hands, camera, puzzles and words. A device is one person's (`play/self.js`), named by the garden of the two or by an answer given once, never guessed; without a name no chapter opens.
- **Living Adventure** ([audit](EVOLUTION_1_AUDIT.md), [design](EVOLUTION_2_DESIGN.md), [order and ideas](EVOLUTION_3_PRIORITIES.md), [calls, messages, TikTok](EVOLUTION_4_CONTACT_AND_TIKTOK.md)). Movement with weight, friendly bouts, jokes, one engine for tasks, levels, four more phone apps, and a village that notices. The way they walk and run is new everywhere; everything else is only in the open world, and the chapters' stories, goals and fences are as they were.
- **A present from the owner** ([PRESENT.md](PRESENT.md)). To Anji, and for both of them to open, each on their own device: on the garden's bench and in the menu. His files and his words are never in the repository or on the site: they come from the pairing server.
- **Reasons before questions** (`ui/first.js`). The first time, one page says what notifications and location are for. Each is asked for by a press of its own, a refusal is kept and explained, and both can be changed in the settings. «وصل» is said only when the service worker reports that a notification was shown.
- **Arabic only**, like the rest of the game, which has no translation layer.

## Saves

| Key | Holds |
|---|---|
| `snooki-game:w1` | Progress, version 1 |
| `snooki-game:w1:backup` | The last good copy, used when the main one cannot be read |
| `secret-garden:present`, `secret-garden:present:ryan` | How often each of them opened the present and seen to the end; no part of the save |
| `snooki-game:w1:broken` | An unreadable file, kept for inspection |
| `snooki-game:winter-settings` | Quality, sound, camera, steering, text size |
| `snooki-game:winter-device` | What is true of this device only: who plays on it, whether the first page was seen, whether notifications and location were wanted. Never in a copy that goes to another device, and never a position |
| `snooki-game:w1:album`, `snooki-game:w1:keepsake` | Photographs taken in the game; the added family photograph |

No other key is ever written. A save from a newer version is read but never overwritten. New versions add a step to `W_MIGRATIONS` in `play/save.js`.

## Working on it

```bash
npm run dev                                          # then press the winter button on the title screen
npm test                                             # everything, group by group ([the gate](RELEASE.md#the-gate))
npx vitest run tests/winter                          # rules, saves, cars, map
npx vitest run tests/browser/winter.browser.test.js  # a real browser: open, play, save, leave
npm run build                                        # dist/, offline check, private audit
node scripts/winter/dist-check.mjs <folder>          # the built site in Edge, two phone sizes and WebKit
node scripts/winter/check-privacy.mjs                # nothing private in the source or the build
```

These need `node scripts/winter/serve.mjs` running in another terminal:

```bash
node scripts/winter/story-check.mjs <folder>         # plays all seventeen scenes; fails if a line has nobody in the picture
SELF=anji node scripts/winter/trail-check.mjs <folder> # plays the twelve missions of «ساعة المي», the side of SELF
node scripts/winter/trail-walk.mjs                  # whether everything they need can be walked to
node scripts/winter/play-check.mjs <folder>          # plays every activity, driving the real roads
node scripts/winter/phone-look.mjs <folder>          # photographs and measures the phone at four sizes
node scripts/winter/perf.mjs low,balanced,high       # frame rate, draw calls, memory
```

People, dogs and cars are sculpted by `scripts/winter/sculpt-*.mjs` and written to `src/game/winter/assets/`. Edit the scripts, not the output. Roads are baked by `bake-map.mjs`.

**Models on the way to the player:** `build/model-pack.js` rearranges and deflates the baked models at build time, and `engine/model-open.js` gives back the very bytes that were baked (`tests/game/model-pack.test.js` compares all eleven).

**Camera heights:** `g.shot` measures heights from the ground at each point. Pass `abs: true` when the heights are the world's own, or the camera ends up in the sky.

## Measured

Headless Edge at 1280×720 on Intel UHD integrated graphics, with few other programs running. The figures are from this one computer; no physical phone was tested.

| Quality | Garden | Market | Market, night and storm | Inside the house | Start-up | Heap |
|---|---|---|---|---|---|---|
| Light | 49 fps | 57 | 60 | 56 | 4.8 s | 79 MB |
| Balanced | 42 fps | 46 | 51 | 55 | 5.7 s | 107 MB |
| High | 25 fps | 39 | 39 | 47 | 6.9 s | 166 MB |

High is meant for a separate graphics card. With the processor busy, every figure drops by up to a third.

The module adds about 2.9 MB compressed to the offline download of **every** visitor, whether or not they open it. Seven cars are 1.7 MB of that.

## Known limits

- Hands are simple, the dogs' fur is modelled rather than soft, and car window edges look slightly jagged up close.
- The Lamborghini is no particular model, and no car carries a badge.
- The story's people answer only what was written for them. There is no language model in the game; see [LIVING-WORLD.md](LIVING-WORLD.md).
- iPhone and Android behaviour was emulated, not tried on a device.

## Map data

© OpenStreetMap contributors. The road data in `src/game/winter/assets/map.js` is derived from OpenStreetMap and is available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). The credit is shown in the menu and on the map.
