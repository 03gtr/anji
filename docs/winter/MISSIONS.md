# Where one is: missions, messages, leaving and the car

## One person, one save

| What | Where it is kept | Whose |
|---|---|---|
| Chapters, village, track of the save | `w.done`, `w.quests`, `w.scene` as before | the save |
| «ساعة المي» | `w.trail.ryan`, `w.trail.anji` as before | each their own |
| Missions for two | `w.coop` on each device | each device its own copy |
| Messages of the game and whether they were read | `w.mail.ryan`, `w.mail.anji` | each their own |
| The chapter that was left half way | `w.left` | the save |

`snooki-game:w1` stays version 1. `mail` and `left` are optional: an older save has neither and opens as it was.

## Messages (`play/mail.js`)

A message has a fixed id and is sent once under it. It is *new* until the player has put its card away. A card taken away by something else, or a page shut with the card open, leaves it new. Reading is written down at once.

The word at the garden's gate about the last night of the year is one of them (`nye`). It used to be a thing standing at the gate that spoke whenever somebody came near, with no memory, and the goal on the screen said the same again. Now it is sent when the chapter is open (`nyeOpen`), its card comes once at the gate for each of the two, and it stays in the log and in the list of missions. The chapter itself also begins at the lookout.

## The telephone (`play/pocket.js`)

One button in the corner for both. The number is what is really unread for whoever holds the device: messages of the game, letters of the other one, and for her the story's own letters and notes. A press leads to the nearest of them. It does not open while the car moves, nor over a talk, a door or a fade that holds the hands. While its screen is coming up (0.6 s) no button on it takes a press, because a button that moves away under a finger loses it; a press then brings the screen up at once. This is a notice inside the game; it says nothing about a notification of the system.

## The list (`play/journal.js`, `ui/journal.js`)

The rows are worked out each time from the save and never kept. States: `current`, `ready`, `wait` (only when the other one is really awaited), `locked` (with the reason), `done`. The page «السجل» holds what is over and every message; from there a thing can be lived again by choice.

## Living again, leaving, giving up

- A finished chapter begins again only by choice, always as a replay: the save is put back afterwards, except what was read or written meanwhile.
- **Leave** takes the player out to the garden. A mission with parts keeps its part, a chapter is remembered as left.
- **Give up** asks first, takes back what was picked up since the chapter was last begun, and touches nothing older. What an attempt that was left had found stays: the village was walked in between, and none of that is taken away.

## One's own car (`play/summon.js`, key `L`)

It moves the one car that is already there: the nearest free place on the right side of a street within reach, along the road, touching no wall, person or car, with room for its door. Within 13 m the same button walks to the door and gets in; where something is in the way, the car comes round instead. Nobody is set down at a door they did not reach, and who sits is told to get up first. With no room it says so and nothing moves. In a mission, a race, a house, or while somebody sits in it, it says why not. In the shared world the place goes through the room like any other parked car, so both see one car.

## Tests

`tests/winter/missions.test.js` (rules), `tests/browser/missions.browser.test.js` (one page, then two pages over the real room, Edge and WebKit). Two browsers on one computer are not two telephones.
