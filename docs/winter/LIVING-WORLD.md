# The living world: design and trade-offs

The second half of the winter: six cars and a garage, the Jojo chapter, Ryan as a companion, a phone, needs and days, and dreams. The first half is described in [PHASE-0.md](PHASE-0.md), everyday use in [README.md](README.md).

## What had to hold

| Requirement | Consequence |
|---|---|
| A static site with `connect-src 'none'` | No server, no push messages, no model in the released build. Everything below runs on the device |
| Progress is never lost | One save with a version, a backup copy and a cleaner that drops only what is broken |
| The story is fixed | Free play may only read what the story has reached. It never writes story state |
| Phones first | One clock, one check about every 0.7 seconds for slow systems, a fixed number of lights, one roadside car at most |
| Needs are flavour | Hunger and tiredness change words and walking pace. They never fail, block or punish, and can be switched off |

## How it fits together

```text
                      g  (play/core.js: people, cars, prompts, time)
                      │
  free.js ── open world, prompts, the clock (1 game hour = 95 s)
     │
     ├─ day.js        pure: where each of them is at an hour, needs, the calendar
     ├─ living.js     walks them there, sleep, shifts, meals
     ├─ companion.js  Ryan comes on foot from the road, helps, leaves
     ├─ phone.js ──── letters.js, calls.js (what the story wrote; she picks an answer, nothing answers typed words)
     │      └──────── alerts.js (one browser reminder, only if she asked for it)
     ├─ dreams.js     seven places outside the world, left at will
     ├─ events.js     the roadside, the dogs' finds, places that remember
     └─ garage.js     six cars, colours, the driver's seat

  waits.js   every pause in every scene: what is stopped stays stopped
  speech.js  the same button, said to him or to her

  save.js  fresh() → clean() → `snooki-game:w1`, copy in `:backup`
```

`day.js`, `letters.js` and `save.js` need no screen, so their rules are tested without a browser.

## Stopping, and tying hands

A scene is a long function full of pauses. Leaving in the middle of one used to be the easiest way to break the game, so there is one set of tools and nothing goes around it:

| Tool | Does |
|---|---|
| `g.wait`, `g.sleep`, `g.until` | Pauses that end with `Stopped` when the scene is stopped |
| `g.still()` | Take it before waiting for something else (a download, a picture); call it afterwards. It ends the scene if it was stopped meanwhile |
| `g.hold()` | Ties the player's hands and returns the release. Releasing twice, or after a stop, does nothing |
| `g.card`, `g.fade`, `g.bring` | The title card, the fade and loading, for scenes. Do not call `hud.card`, `hud.fade` or `g.load` from a scene |

Apart from `g.hold()`, only two places set `g.busy`: stopping the story, and the edge of a dream, which puts it aside and gives it back.

## Trade-offs

| Decision | Instead of | Gained | Given up |
|---|---|---|---|
| People follow a timetable computed from the hour | Simulating them minute by minute | Costs nothing while they are far away, always the same after a reload, testable | They do not improvise between two places |
| Ryan starts 90 m away on a real road and walks over | Appearing beside her | He never teleports into view | She waits about half a minute |
| Only written letters with answers to pick, marked «من الحچاية» | A field to type in, answered by matching words or by a model | Nobody is ever answered in a real person's name by a program | She cannot say something of her own to the story's Ryan. Her own words go to the real one, in the shared phone |
| Letters arrive only while they are apart | A timer | No spam, and no reason to wait | Quiet when they walk together, on purpose |
| One reminder, only while the page is open in the background | Push messages | No server, no tracking | A closed game is silent |
| Events depend on the day, the snow and the story | Random chance | Repeatable, explainable, no contradictions | An attentive player can work out the pattern |
| The phone works only in free play | Everywhere | Nobody can phone someone who is not there yet in the story | Scenes use the help panel instead |
| Over the phone Ryan gives the same hints as the help panel, then offers to come | A separate set of answers | One place to keep right | He knows the hunt and the current goal, nothing else |
| A full album refuses a new photograph | Dropping the oldest | She never loses one without choosing it | One more step at eighteen |

## Living events

| Event | Waits for | Limits |
|---|---|---|
| Salam's van stuck at the roadside | The storm scene done, daylight, lying snow, already driving on a long road | Every other day at most; driving past costs nothing |
| A dog finds something | Lying snow, a walk, the dog beside its person | Once in five game hours, eight finds in all |
| A place reminds of what happened there | That scene done, standing there on foot | Once for each of the two, five places |
| Ryan's own rounds | Being seen, at an hour when he walks or runs with Snooki | He stops when she comes near |
| A letter that opens New Year's evening | The last evening of the year, once the chapter is reachable | The story menu opens it as well |
| Weather turns, letters, calls, dreams | Hour, day, what the story has reached | See `free.js`, `letters.js`, `dreams.js` |

## The device

The story's phone and the phone of two are one device (`ui/device.js`, `ui/device.css`), with pages in `ui/phone.js` and `ui/duo.js`, shared pages in `ui/apps.js` and an on-screen keyboard in `ui/keys.js`.

- Opening lifts the phone in the character's hand and brings the camera over the shoulder; then the screen fills the whole view. Closing puts back the camera, the pose and what was going on.
- While it covers the view `g.covered` is true and the world is not drawn (`stage.rest`). In the shared world the line stays open, so letters and presence go on.
- Battery and clock in the status bar: the clock is the game's in the story and the real one between the two.
- Calls between the two are shown as not available. There is no voice in the game.
- Nobody answers in Ryan's or Anji's name: what is typed goes to the other person or nowhere. `tests/winter/sealed.test.js` keeps it that way.

## To look at again if this grows

- **Offline download.** Every visitor's service worker stores the winter, opened or not. If that becomes too heavy, store it the first time the winter is opened.
- **One clock check for everything.** Fine for a dozen rules. With several dozen, a queue sorted by time would be cheaper and easier to follow.
- **Letters in one file.** Past about a hundred, split them by who wrote them.
