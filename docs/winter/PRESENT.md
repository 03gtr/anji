# The present on the bench

Something from the owner to Anji, and for both of them to see: a page of his, his words, and a film of his with its own song. Each is told about it on their own device, opens it there, and may keep the film or see it all again as often as they like. Neither needs the other for it, and nothing one of them does with it changes anything for the other.

**None of it is in this repository or on the public site.** The files and every word about them lie in `private/present/` on his computer (ignored by git) and in a store of the pairing server. `scripts/audit-private.mjs` fails a build that holds any of it.

**It is not locked.** No link, no pairing and no password is needed, only a device that is Anji's or Ryan's; so the game's pages can always fetch it, and whoever finds the address and pretends to be one of them can as well. The owner decided this on 2026-12-29. What the server gives him instead is that he can take it away at any time: `node scripts/pair/present-put.mjs --take-away`. A phone that has all of it keeps it; on any other the box is gone the next time somebody comes in.

## How it goes

| Step | Where | What holds |
|---|---|---|
| is there one | `present.html?list`, unseen | asked once each time somebody comes in; with no line, what this device was told last time stays true |
| told | `src/game/winter/play/present.js` | on her device and on his; once each time they come in, and not again once the news was touched or the box was opened. Between 4 and 12 by the device's own clock it is his good morning (`dawn` in `words.json`), at any other hour the same without the greeting (`news`). Other words are news again |
| always there | the winter's menu, and the pause in the village | one line, for as long as there is a present |
| found | the bench in the garden, open village | the garden's existing bench, door and prompt; a touch on the news marks the garden's gate |
| opened | `present.html`, `src/game/present/main.js` | her touch is what allows the sound; the game is silent and is not drawn behind it |
| the page | `present-stage.html` becomes it | the owner's file, byte for byte; the first seconds, while it is still dark, show lines of its own code over it; it says when it is done |
| his words | beside the picture the page ends with | the number grows, then a line at a time, as long as it takes to read |
| the film | a `<video>` | whole, from 0, aloud, with its own sound track; nothing to press; if a call stops it, a touch goes on from there |
| after it | two choices | only on the film's own `ended`: save it, or see all of it again |

## A notification on their phones

`node scripts/pair/announce.mjs present` asks for the owner's code and knocks once on each of the two devices, in his words; the good morning goes only to a device whose own clock says morning. It goes the way of every knock here (Web Push, the switch for updates, quiet hours), so it reaches a phone that is paired and has notifications switched on, and no other. Each device has its own answer, and the script says what it means and what is missing there. `ok` is the push service's word that it took it: whether it was shown is not known. Without a knock they are told inside the game.

## Keeping the film

`src/game/present/keep.js`. Android and computers: an ordinary download of the very bytes. iPhone and iPad: the share sheet, where "Save Video" is, because a download there goes to Files. Safari lets the page inside the game download out of its memory only where the game's own policy allows `blob:` in a frame; `present-dist.mjs webkit` checks it on the built site. The screen says that a download *began*, never that it arrived: a page cannot know that. A second way stands beside it afterwards.

## Slow and missing network

`src/game/present/load.js` fetches in pieces of 2 MiB and keeps each one, so a broken line goes on from where it was. The whole is compared with the SHA-256 of the original before it is offered. It is kept in a store of its own (`secret-garden-present`): an update of the game leaves it alone, and it opens without a network and without the server. The game's own download does not carry it. A browser that plays no film out of memory gets it from that store by way of the offline worker, and one that will not do that either plays it straight from the server, for which it needs the line. That one address answers also without the name of a page, because a phone's own player gives none.

## What it remembers

One key for each person, `secret-garden:present` (hers) and `secret-garden:present:ryan`: `{ opened, seen, heard, about }`. It is in no save, in no chapter, and is not sent to the other device.

## Putting it there, and trying it

```
node scripts/winter/present-pack.mjs <page.html> <film.mp4> <words.json>   # copies the files unchanged and writes down their sums
node scripts/pair/present-put.mjs --dry-run                                # then without --dry-run: into the server's store
node scripts/winter/present-check.mjs out edge 390x844                     # the real files, walked through; records the sound and compares it
node scripts/winter/present-dist.mjs                                       # the built site, strict policy, a room on this computer, then no network
npx vitest run tests/winter/present.test.js tests/browser/present.browser.test.js
```

The tests use a page, a tone and words made for them (`tests/fixtures/present`). Cost: 19 entries in a free Workers KV store.

## Not known

No real phone has opened it. In particular the share sheet of an iPhone, its silent switch, and the sound of a phone's own speaker are not something a computer can show.
