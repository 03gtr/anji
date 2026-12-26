# Two heroes

Ryan and Anji are both played. His device tells his story and hers tells hers; it is the same winter, the same village and the same ending.

## Who a device belongs to

`play/self.js` answers one question, and everything else asks it.

| What follows from the name | Where |
|---|---|
| Whose body the hands move | `g.setWho`: on a named device it gives them to that person, whoever is asked for |
| Whom the camera stays with | `g.me`, which is `g.who` |
| Which side of a chapter is told, under which title | `story/index.js`: `side(s.play)`, `side(s.title)` |
| How the player is spoken to | `g.her()`, `play/speech.js` |
| Whose errands, memories and telephone are offered | `play/trips.js`, `ui/menu.js`, `play/phone.js` |

The name comes from the garden of the two (`duo/`: it always wins), or from the answer given once on the first page. It never comes from who opened the room, who came first, who was played last on this browser, or who a scene is about. Without a name `g.story.from` asks, and without an answer nothing opens and nothing is written.

If the person is changed in the settings in the middle of a chapter, that chapter begins again on the right side. Finished chapters stay finished.

## What is kept apart

| State | Kept in | Shared? |
|---|---|---|
| Person of the device | `snooki-game:winter-device` | never |
| Progress, clues, choices | `snooki-game:w1` on each device | never merged |
| Hands and camera | the open page | never |
| Where the other one stands, seats, missions, games | the room (`server/pair`) | yes |
| A chapter for two | the room keeps its number and who agreed | each plays their own side |

The save format did not change: the same seventeen ids, the same keys. A save from before is read as it is, and goes on at the same chapter from that person's side.

## The chapters

| Id | Ryan | Anji |
|---|---|---|
| `dawn` | climbs a little further each dawn and leaves stones | the same three dawns, below: keeps the garden lamp lit, and sees a light far up |
| `back` | drives home with a paper that does not fit an old story | takes the lanterns out, the dog steals them, she knows the sound of the car |
| `lanterns` | three lanterns, found together | the same, from her side, with the dogs to call |
| `boot` | finds the ticket in the boot | chooses where the lanterns hang; he comes back with another face |
| `market` | asks along the market | hangs the three and lights the way through the garden |
| `dark` | brings the power back, box by box | the house by hand and by candle, and the village coming back through the window |
| `storm` | follows a van into the snow for a stranger's rope | leaves lanterns at the bends so whoever is out finds the way |
| `count` | lays what was said against what was found | hangs the lanterns again, lays what he said against what she saw, and decides whether to press him |
| `jojo` | talks with Jojo in the square | earlier that day: the house, the memory of the square, and a wait |
| `weight` | puts four things in front of her and is silent | reads what she wants, in her own time |
| `prints` | the hill, and a light for the way home | follows prints in the snow, rings him, and comes back to the light he put out |
| `here` | comes to the bench | sits there before he comes, and chooses what is said |
| `feast` | goes for the tree and brings it home whole | makes room for it, and dresses it her way |
| `newyear` | midnight at the lookout | the same, in her own car, with her own wish |
| `boxes` | three odd goodbyes at the market | boxes for a move nobody told her about |
| `chain` | the car will not start in the cold | finds who said it first |
| `calm` | answers, comes, listens | rings, tells it in her own order, and decides |

She learns of lantern 17 in `weight` and not before. Nobody chooses for the other one.

## Checked by

`tests/winter/self.test.js` (the name, and what follows from it), `tests/browser/hero.browser.test.js` (both sides in a browser), `tests/browser/duo-play.browser.test.js` (one chapter, two devices at once), `scripts/winter/story-check.mjs` (`SELF=ryan` or `SELF=anji`: every chapter played to its end).
