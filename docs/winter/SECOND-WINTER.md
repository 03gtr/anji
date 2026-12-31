# «ساعة المي»: three stories after the winter

Twelve missions, a race and a secret scene, for Ryan on his device and Anji on hers. They open from «ساعة المي» in the winter's own menu and from the page «الدرب» in its book. Nothing that was in the game before is changed or removed: the seventeen chapters, both sides of them, the endings, the older seasons, the pairing and the gift are as they were.

## The story

In a year without rain the clockmaker Yonan shut his own water clock, so that the lower houses could drink, and asked the boy who helped him, Hanna, to keep quiet about it. The village made up its own reasons. In February the snow goes, and Snooki digs up one half of a brass disc while Husky steals the other. The question under all three stories is what one does with somebody else's secret.

Yonan, his workshop, the orchard, the passage and the clock are invented. Hanna, Sarkis, Salam and Jojo are people of the winter before.

| Story | Begins with | Is about | Ends with |
|---|---|---|---|
| 1 «نص القرص» (mystery) | the two dogs find the same thing on the same morning | a box that takes two to open, three tellings of one clock, a passage under the floor | the clock, and a valve shut on purpose |
| 2 «حچي الكنز» (it widens) | a litre of water becomes a jar of gold on the way to the market | a rumour, a lower orchard whose gates are stuck, the boy who kept quiet, a wall that cracks | how many hours are left |
| 3 «ليلة المي» (the event) | four doors in the rain, and a bell in the night | a night of water, a man in the dark, a wheel that has to be turned below and above | the first dawn the clock strikes again, told the way the player chose |

## The missions

Each has a side for him and a side for her: another place, another task, another goal, other words. `node scripts/winter/trail-check.mjs` plays both.

| | Mission | Ryan does | Anji does |
|---|---|---|---|
| 1 | `thaw` | follows Snooki's nose through the snow, digs, reads the half | walks up to Husky, who runs from whoever runs |
| 2 | `halves` | finds the workshop, sets the four rings from two sets of notches | tunes five pipes by ear, plays the song back to the lock |
| 3 | `tales` | hears three people and lays each telling beside what was found | copies marks from three walls, spells a fourth word with them |
| 4 | `below` | sends daylight down with mirrors, one opening after another | walks the dark by that light |
| 5 | `treasure` | keeps watch over the workshop at night, tells three sounds apart by ear, chooses where a false trail goes | calms three rumours in the market with answers nobody can repeat |
| 6 | `weirs` | turns four gates that move each other until all are open | weighs stones against the share the orchard once had |
| 7 | `boy` | beats the missing tooth into the wheel with Marius, works out the shares written inside it | walks at Hanna's pace, lights the lanterns on the way and hears him out |
| 8 | `crack` | finds which of five cracks is growing, and says it to the man with the pump | reads three water marks, works out the hour, gets out before the water |
| 9 | `wake` | drives in the rain to four houses and gets them out of bed | rings the church's bell, carries a flame from lantern to lantern |
| 10 | `lost` | goes after a bark in the dark, lifts what blocks the way, brings Hanna to the light | follows Husky to the right one of three wells, pulls them up |
| 11 | `turn` | turns the red wheel to the beats and keeps the clock's wheel level | turns the gates in the order of Hanna's song; decides where the water goes |
| 12 | `ring` | sets the whole disc, raises the bell's weight | clears the channel ahead of the water; and the telling, for both |

Beside them: `race` (eight flags round the workshop against one's own dog, can be run again, keeps the best time), eight brass teeth to find near places that have a name, and `teeth`, a scene that opens when all eight are found and the third story is over. After the end the bell is heard at six in the open village.

## Two people, two devices, no pretence

The two are never needed at the same time, and the game never says that they are playing together when they are not. While Anji plays, Ryan is in the scenes the story puts him in and nowhere else, and the other way round; nobody follows as a stand-in for a second player.

What one of them did can reach the other device as **four marks**: at the end of five missions the game shows them, they are said on the telephone or shown, and typed in on the other device. Nothing is sent. They carry the mission, the person and one small choice, with a check digit, and they change something real there:

| Marks of | On the other device |
|---|---|
| `thaw` | two of the four rings are already set |
| `treasure` | a heap of earth where the false trail ends, with something in it |
| `crack` | more time on the night of the water |
| `turn` | the end knows whether both sent the water the same way |
| `ring` | a line in the book |

Without them everything can be played to its end. They are not a secret and unlock nothing private: somebody who types marks at random gets, at worst, one of the lines above.

This does not use the room of the pair, because a story one of them has not reached yet must not depend on a server or on the other one being there.

## How it is built

`src/game/winter/trail/`

| File | What |
|---|---|
| `logic.js` | the rules of the puzzles, without a picture: light and mirrors, gates, weights, the map of the passage |
| `signs.js` | the eight marks and the four-mark sign |
| `keep.js` | the book of each person, and what may be read into it |
| `places.js` | the workshop, the orchard and the space below; put up within 380 m, taken down beyond 460 m |
| `acts.js` | the things one does: smell, chase, mirrors, gates, beats, hearing, pulling, carrying, keeping level |
| `sheets.js` | the puzzles on paper: rings, pipes, cipher, sums, the disc |
| `arc1.js` `arc2.js` `arc3.js` `extra.js` | the missions |
| `index.js` | what is open, what a mission holds in its hands, its end, the page in the book |

A mission is a list of parts. Each part puts its scene together itself, so one that was broken off goes on from the part it was in. Everything a mission builds goes through `T.keep` and is taken away in one `finally`, however it ends.

Three small things of the engine changed. Somebody who speaks while they are elsewhere is a voice, and the picture stays with whoever hears it; before, the camera looked at an empty place (`play/direct.js`). The few real lamps of a device go to the trail's lanterns first when one stands near them (`play/core.js`). In the space below the workshop the goal has its marker, as outside (`ui/hud.js`).

No dependency, no server, no permission and no request to the network was added, and the content security policy is untouched.

## The save

A new key, `trail`, in the winter's own save (`snooki-game:w1`), with one book for each person: missions done, the part one is in, choices, marks received, teeth, best time. The version stays 1. A save without the key gets two empty books and keeps everything else. A malformed one keeps what can be read in it. An unreadable save goes the way it always went (`play/save.js`: the backup, never an empty one over a good one). «بداية جديدة» of the winter leaves the two books alone. Points are given once for a mission, however often it is played.

A version from before this one that opens a newer save keeps `trail` as it finds it, because the save has always carried on what it does not know.

## Honest limits

- There are three human bodies in the game. Marius, Sabri and Jalal wear the neighbour's in other colours. Rabi and Lama are heard on the telephone and not seen.
- The places are built from simple solids like the rest of the winter.
- The difficulty «سهل» takes the clocks away and slows what has to be caught. A clock that runs out never ends a mission; it changes a line or an order of things.
- The marks have one check digit. About one wrong mark in ten is taken for another valid sign.
- What was tested, and on what, stands in the record below. No telephone was used.

## Record

| | |
|---|---|
| Stage | made and tested on the owner's computer; what came after stands in the pull request and in the runs on GitHub |
| Branch | `release/second-winter`, one commit on `1c75bbf` |
| Before it (production `1c75bbf`) | unit 2782 of 2782; present 13, winter 13, hero 17, duo-entry 6 in Edge; offline store 58 files; private audit clean |
| This version | unit 2809 of 2809; the sixteen 3D suites: 155 of 155 in Edge, 142 of 142 in WebKit, nothing skipped; build, offline store (58 files) and private audit clean. The 2D browser suites are played by GitHub for the pull request |
| The built site | as each of the two, in Edge: the first mission begun, left and kept; then without a network another one played and kept |
| Every mission, both sides | played to its end by `trail-check.mjs`, 24 of 24 in Edge; a part of them also with help, with other answers, with a sign read, on 390×844 and 844×390 with a finger, and in WebKit |
| The seventeen chapters from before | played again to their ends for both people, because of the change in `play/direct.js` |
| On foot | `trail-walk.mjs`: everything a mission needs can be walked to, and nobody begins inside a wall |
| Telephones | none was used |

What an independent reading of the code found, and what was done about it:

- The second mission began inside the garden's house. Moved; `trail-walk.mjs` tries every beginning now, and so found that Anji's last one began inside a neighbour's. Moved too.
- The blinking light below could not be read on a device with one real lamp. The openings themselves are drawn now, and a lamp that blinks is no longer taken for a new one.
- A finished mission played again took away the place where the current one was left. Guarded, with a test in `trail.browser.test.js`.
- Below the workshop a goal had no marker. It has.
- The last person woken in the rain could vanish from the next scene; the channel stayed in the village when the run was broken off; a pause lost the race against the dog; the husky was spoken of as «he» and not by the name the player gave. All put right.
- Left: when the browser takes the picture away in the middle of a mission (a lost WebGL context), an error is written to the console. The mission is kept to its last part.

Left as they were, from before: the `s2-living` suite fails now and then in WebKit, and `s2-m06` can hang while it cleans up. Neither has a known cause.

What could come next is not decided. The stories leave room for it: a clock that rings once, and a boy's small clock that runs again.
