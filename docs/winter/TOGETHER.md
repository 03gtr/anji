# Two people, one winter

How Ryan's device and Anji's device enter the same world. The game stays one game: nothing here is a second map, a second story or a second save.

**The public game and the private world are two different things.** The address of the game is public: anybody who opens it plays the story alone, on their own save. The shared world, which players know as «حديقة أنجي», is for two devices, and the address opens nothing of it. It opens with one private link, and with nothing else. Whatever a visitor's device sends (a guess at the code, at a link, at a sign-in) is refused, and no answer says whether a pair exists.

## The parts

```
 Ryan's device                      server/pair (one Cloudflare Worker)              Anji's device
 ┌───────────────┐   WebSocket     ┌──────────────────────────────┐    WebSocket    ┌───────────────┐
 │ winter + duo  │ ───────────────▶│ one Durable Object, one pair │◀─────────────── │ winter + duo  │
 │ keys: device  │   ciphertext    │ rules · seats · missions     │    ciphertext   │ keys: device  │
 └───────────────┘                 │ waiting letters (ciphertext) │                 └───────────────┘
                                   └──────────────┬───────────────┘
                                                  ▼ Web Push (kind only, never words)
```

| Part | Where | Knows |
|---|---|---|
| Rules | `src/game/winter/duo/rules.js` | What a move is, who may make it. Shared word for word by the server and the game |
| Room | `server/pair/room.mjs` | Pairing, sign-in, seats, missions, waiting letters. No Cloudflare in it, so it is tested in Node |
| Host | `server/pair/worker.mjs` | The Durable Object: storage, sockets, alarms, push |
| Link | `src/game/winter/duo/` | Device keys, encryption, socket, reconnection |
| Vault | `src/game/winter/duo/vault.js` | The sealed copy of a save: made, checked and opened on the device only |

## Decisions

1. **One room for the whole server.** There are exactly two people. A list of rooms would be something to guess, search and leak.
2. **The owner's code** opens the room the first time, and again after a lost phone. It lives in the host's secret store. It is at least 20 characters, and wrong guesses are counted per network address, apart from wrong links. Five of them from one address close the code for that address for 15 minutes: somebody on the same Wi-Fi could make Ryan wait, nobody elsewhere can. Without it a stranger who finds the address can do nothing.
3. **One link, and it is everything.** Ryan copies one link and sends it to Anji. Opening it opens the garden: no request, no yes of his, no number, no password, no second link, and he does not have to be online. The same link works again tomorrow, after a year, and on her next phone. No clock ends it; only he does.
   How: his device makes the keys of her seat, seals them (AES-256-GCM, under a key drawn by HKDF-SHA-256 from the secret of the link) and leaves them in the room. The secret stands after `#`, so it reaches no server log, and the room keeps only a hash of another value drawn from it. A phone that opens the link proves that value, gets the sealed keys, opens them itself, checks that they are the ones his device made (the link carries the fingerprint of his keys), and signs in with them. The room never sees the keys or the secret.
   **The trade-off, plainly: whoever has the link can come in, in her place.** It does not prove that the person is Anji, and nothing in the game says that it does. Somebody she forwards it to, or who reads it in the chat, sees what she would see: the garden, and the letters that wait for her. Letters already delivered to her phone do not come with the link, unless that person also brings back her sealed copy, which the link can open. One page is in her seat at a time: the newest one, and the other says so. Ryan stops the link with one press, and gets a new one. And because his device made her keys, a letter in her name proves that it came from the link or from his device, not from her alone.
   *Changed on 2026-12-25:* before, a link worked once and he said yes to her device after comparing six digits. That kept a stranger with the link out, and it was too much for two people.
4. **No accounts and no session tokens.** Each device holds a signing key that cannot be exported, and signs the server's fresh question at every connection.
   **Ryan's panel** has a password on top of that, so that somebody holding his phone cannot copy the link from the page, change it, or end the pair. The link itself is kept in the storage of his browser, which the password does not seal: the lock of his phone protects that. He chooses it on his device; what is sent is a key stretched from it (PBKDF2-SHA-256, 600,000 rounds), and the room keeps only the hash of that key. The room itself refuses `link`, `unlink` and `unpair` on a line that has not given it in the last 30 minutes. Five wrong ones shut the panel for 15 minutes, and that count is stored. Forgotten: the owner's code clears it, and nothing else changes. One order does not wait for the password in the room: stopping the link of a phone that is lost (`lock`), because it may be given without a line and carries his device's signature. The page offers it only inside the open panel.
5. **Private words** are sealed with HPKE (RFC 9180, authenticated mode) by a maintained library. The server holds a sealed letter until it is delivered, at most 30 days, then deletes it. History lives on the two devices. Limit: no forward secrecy, so whoever takes an unlocked device can read what is on it.
6. **Real location** is sealed the same way, passed on only while its owner's switch is on, and never stored. The yes lives in the open page: closing it, losing the line, opening a second page or pressing stop ends it, a new line needs a new yes, and the server cannot switch it on. The game's own "nearby" uses game coordinates only.
7. **The real map** is drawn from the OpenStreetMap roads already in the game. No map company learns where anybody stands.
8. **Who decides.** Each device owns its own body and the car it drives. The server owns everything two people could disagree about: seats, invitations, mission steps, scores. Every such move carries an id, so a repeated one counts once.
9. **Chapters together** (`duo/watch.js`) are played by both at once: each plays their own side of the chapter, with their own hands, camera, decisions and save, and nobody waits. What crosses the line is that the other one is there: near which place, doing what, a heart, a laugh, a message. What they were told or found does not; that is theirs to say. If one leaves or the line breaks, the other plays on. One agreement is one chapter: when it is told, both are back in the shared village. Whoever goes out on the way is said to have gone out, not to have finished. Somebody who has not come to that chapter yet plays their own next one, so nobody is told ahead of their story. A chapter agreed on while one is outside begins when both are in the world, and the last of the two to finish closes it.

10. **Each one's own winter** is put aside on entering and put back on leaving: place, hour, weather, cars, a half-played chapter, the story phone's promises. Whoever came in from the opening menu goes back to it.
11. **Nothing is done to anybody.** A game, a gift, a ride, a plan or a chapter waits for the other's yes, and each can be switched off.

## How each chapter is for two

| Kind | Chapters |
|---|---|
| One scene, lived from both sides | `back` `lanterns` `weight` `here` `feast` `newyear` `calm` |
| Each somewhere else, with the line open | `dawn` `boot` `market` `dark` `storm` `count` `jojo` `prints` `boxes` `chain` |
| Made for two, cannot be finished alone | the missions `halves` `wires` `star` `road` |

## What the server can see

That two devices exist, when they are online, game positions, mission steps, message sizes and times, and the push address each browser gave. Not letters, not real places, not photographs. While a chapter is played by both, the name of the nearest place in the game and a word for what each is doing (walks, drives, talks) pass through the room unsealed, and are not kept. No line of the story and no choice does.

## The one link, step by step

0. Once, on Ryan's device: the game's settings, five taps on the last line («لعبة شخصية مصنوعة بحب…»), the owner's code, and a password of his own for the panel. From then on his settings show «لوحة ريان». No other device shows it. Hiding it is for quiet and protects nothing by itself: the code of the game is public, and the room is what refuses.
1. In «لوحة ريان» he presses «نسخ رابط حديقة أنجي» and sends it to her. It is always the same link, until he stops it. He should not open it himself on another device: it would come in as Anji. On his own device the game says that the link is hers.
2. She opens it, and her device comes in as Anji. The winter's story begins by itself: its opening on a new phone, the chapter she was in on one that played before. Once every chapter that begins by itself is told, the link opens the shared garden instead. She types nothing and presses nothing, and the page asks the browser for nothing. From inside the story the shared garden and his letters are in the pause menu; her chapter waits as it was. One exception: a new phone that finds a sealed copy of her game asks about it first. A page nobody looks at (a preview in a chat) does not come in.
3. «أنجي دخلت الحديقة» appears on his side when the room has heard her device from inside, or when he is back.
4. Afterwards the game on her phone remembers. The link is needed again only on another phone, in another browser, or after she left by her own hand.

The link leads to `garden.html`, which is the game's own page under a second name. A phone that has an older version of the game stored for offline use would answer the usual address with it; it has never heard of this name, so it fetches the new one.

## The door

The room asks every line which device it is, and answers these from Ryan's device only. The page of the other one does not show them, and the room refuses them if they are sent anyway.

| Only Ryan | Only Anji | Both |
|---|---|---|
| Copy the link, stop it | Come in with it, on any phone of hers | Everything in the world: walk, drive, write, plan, play, give, accept, refuse |
| | Leave with her own phone (her seat stays, and the same link opens it again) | Their own notifications, location and status |
| | | Their own copy: on, off, restore |
| End the pair, or start again with the owner's code | | |

His control ends at the door. Nothing she does inside waits for his yes, and nothing inside tells him more than it tells her.

## A new phone for Anji

She opens the same link on it. That is all, and he need not be there: same Anji, same garden, missions, plans and gifts. On an older phone that is still open the page says that the garden is open on another page. The new phone finds the sealed copy and asks her before it brings anything back; the key of the copy came with the link.

**A pair from before the one link** goes on as it is. Her phone keeps the keys it made. If she opens the new link on any phone, that phone takes the seat with the link's keys, and the keys from before are over. A letter names the phone it was sealed for: one that leaves his device while the seat changes hands is refused by the room, sealed again, and only then sent. A letter sent by the old phone and not yet read is still opened with its old key.

**The link reached somebody else, or her phone is lost:** «وگّف الرابط» stops the link and every device that came in with it, on the line it has open too, and makes a new one. The order is signed by his device and kept there until the room has carried it out: with no line the page says «بعده ما توقف», and it goes out by itself with the next line. From then on:

| | |
|---|---|
| The link, sign-in and open lines | Refused and closed. The keys are remembered as shut out, so a copy of them opens nothing |
| Notifications | Its push address is deleted |
| Location | Any sharing ends, on both sides. A new phone starts with it off |
| On the phone itself | When it next reaches the room it erases its keys and letters, after checking that the order carries his signature: the room cannot order that by itself. **A phone that never goes online again keeps what is on it:** its screen lock is what protects that |
| What he writes meanwhile | Waits on his device and is sealed for the new keys |

**His own lost phone:** on the new one he opens the settings, taps the last line five times, types the owner's code and ticks «انقل ريان لهذا الجهاز». He chooses a new password for the panel. The old one is shut out and the pair ends, because the old link carries the fingerprint of his old keys: he copies the new one and sends it to her. Her copies are then sealed again with the key of the new link, so a key she wrote on paper before has to be written down again. If her phone is lost too in the moments before that is done, only the paper key opens the copy. His copy comes back with the key her phone keeps.

## The copy of a save

A save lives in the browser of one phone. So that a lost phone does not take it along, each device puts a sealed copy in the room.

```
 her phone                         the room                     his phone
 key of the copy ─ sealed copy ──▶ keeps the copy, no key
              └── the key, sealed for his phone as a letter is ──▶ keeps the key, cannot ask for the copy
 new phone    ◀── the copy ───────                         ◀────── gives the key back, sealed for the new phone
```

- **Sealing:** AES-256-GCM with a key stretched by HKDF-SHA-256 from 160 random bits, both from the browser. Whose copy it is and which part are bound into it, so hers does not open as his.
- **When:** while the winter is open and online: at most every three minutes, within one when a letter came or went, and by «انسخ هسه». Only when something changed.
- **It is on by default.** Her settings say so («النسخة المقفولة»). Switching it off deletes the room's copies.
- **An earlier copy** stays beside the newest for at least a day, also after «كمّلي بلا النسخة», and can be brought back from the same page.
- **Wiping all letters** wipes them from the copies too. One letter taken back leaves the copies with the next one, and the earlier copy within a day or so.
- **Leaving, and the end of the pair:** leaving asks whether to delete the copy. When he ends the pair, hers waits thirty days for her to come back and is then deleted.
- **Coming back:** every part is fetched, its sum checked, opened, and its version and shape checked before one letter is written. A damaged newest copy gives way to the earlier one, and she is told. A line that breaks half way writes nothing. What was on the phone before is put aside and can be brought back. After a second copy, what stood there before the first one is still kept and comes back after it. A copy written by a later version of the game asks for the page to be refreshed.
- **A new phone never writes over the old copy** before she chose to restore it or to go on without it.
- **The key on paper:** «بيّنه» shows eight groups of four. It is needed only if both phones are lost.

| Comes back | Does not come back |
|---|---|
| The story, seasons two and three, the winter, with their earlier safety copies | Anything done after the last copy |
| Settings of the game and of the winter, and the first garden | The family picture and the private memories she loaded from her device: she was told they never leave it |
| Letters she wrote and read, up to about 900 KB, newest first | Letters older than that. They stay on his device |
| Pictures taken in the game | Notification and location permissions: a new phone asks again |
| The shared world: missions, plans, gifts (they live in the room) | |

**Limits, plainly.** The room could hand back an older copy than the newest; the date is shown before restoring. Whoever holds both the room's storage and his unlocked phone, or the storage and the link, could open hers. Both phones lost and no key on paper: the copy cannot be opened by anybody. «وصلت» and «انقرت» are passed on by the room and are not signed, so a dishonest room could show them too early; it cannot read, invent or take back a letter. A stranger with a script could use up the free plan's daily requests and make the shared world unreachable for the rest of that day; the game alone is not affected.

## Under a letter

| Mark | Means |
|---|---|
| بانتظار الخط | On this device only; it goes when the line is back |
| اندزت | The room holds it, sealed |
| وصلت | The other device said it arrived |
| انقرت | The other device said the letters were opened, unless read marks are switched off there |

Every letter has an id. The receiving device remembers the ids it has had, so a repeated one is shown once and an old one sent again is refused. Receipts are repeated until the room confirms them. Letters leave one at a time, each after the room has answered for the one before, so a long row written without a line keeps its order.

**Availability:** متاح, مشغول or بعيد is each one's own choice, or away when the page is hidden; offline means no line. Busy and away stop nothing: the letter still arrives.

**When the line breaks:** the page notices at once when the device says there is no network, and after a sleep it asks the old line for a word before trusting it. The room hears a «ping» from every open page and closes a line that has been silent for two and a half minutes, so nobody is shown as there who is not. A letter written meanwhile waits on the device, goes once, in order, and one taken back while it waits never goes.

## The phone's way back

Back, on a phone or in the browser, goes one step: the opened picture, then the page of the phone, then the phone itself, and only then the winter's own menu. It never leaves the winter from inside the phone. An answer of the room that comes late does nothing to a page opened after it was asked.

## Permissions and privacy

| Asked for | When | Refusing it |
|---|---|---|
| Notifications | After her or his own press, never at first load | Everything works while the page is open |
| Real location | After a press; used on the device for the real map | The game is played in full without it |
| Sharing location | A second, separate yes. Ends when the page closes, the line is lost or stop is pressed | Nothing is sent |
| Phone contacts, microphone, camera | Never | |

## Putting the room online (the owner, once)

The game works without this: with an empty `pair.config.json` nothing of the shared world is offered. The free plan is enough for two people. Do not add a card.

1. Make a free Cloudflare account, or sign in to your own.
2. In `server/pair`: `npm install`, then `npx wrangler login`.
3. In the project folder, first the rehearsal: `node scripts/pair/setup.mjs --dry-run`. It needs no account, builds the Worker, says what would be done and changes nothing.
4. Then `node scripts/pair/setup.mjs`. In this order it puts the Worker online, hands the two secrets to Cloudflare, waits until `/health` says the room is ready and its two keys belong together, shows the owner's code, and only then writes the two public values.
5. Keep the owner's code it shows in a password manager. It is shown once, and it is what moves Ryan to a new phone.
6. Commit `pair.config.json` and `server/pair/wrangler.toml` (public values only) and publish the game.
7. `https://<that address>/health` should answer `ready: true, push: true`.

**If it stops half way** (an error, a closed window, no network): `pair.config.json` and `wrangler.toml` are as they were, and the message says what to do. Running it again is safe. If a run with `--new-keys` was cut off, the next plain run notices that the two keys no longer belong together and says to run `--new-keys` again.

**Tried on Cloudflare's own servers** (2026-12-25, in a rehearsal, with browsers on one computer): one link with his page closed, on two phones and again on the first; a stopped link; letters over a broken line, a restart of the room, a phone shut out and a new one with her game, Edge paired with WebKit, and one notification to Edge with its page closed. **Not tried yet:** two real phones, an iPhone, a notification on a phone.

### The rehearsal

A phone needs a page with https, and the real room listens to the published game only. `node scripts/pair/rehearse.mjs` (after step 2 above) puts a second Worker, `secret-garden-rehearsal`, in the same free account: the same room code and the same built game on one temporary address, with its own keys, code and storage. It touches neither the published game nor the real room nor any file of the project. It is for trying, not for sending to anybody else, and the pair made there ends with it.

| On the two phones | Expected |
|---|---|
| Ryan: the settings, five taps on the last line, the code, a password; then «نسخ رابط حديقة أنجي», sends the link, and closes the game | «انسخ رابط حديقة أنجي. دزّه إلها.» |
| Anji: opens it | «حديقة أنجي», with nothing to press |
| Ryan: opens «لوحة ريان» again, types a wrong password, then the right one | Nothing of the panel is shown before the right one. «أنجي دخلت الحديقة», and the same link |
| Anji: closes the page, and opens the same link once more | The garden again |
| A letter each way; then one with the other phone locked, and one in flight mode | Each arrives once, with honest marks |
| Both enter the world, walk, one shared activity; one phone loses its network and comes back | Both are there again |
| Notifications: allow, close the page, send a letter. iPhone: add to the home screen first | One knock, without the words |
| Location: allow it, look at the other phone | Nothing is shared until «شارك موقعي» |
| Ryan: «وگّف الرابط» | Her phone is out at once, and the old link opens nothing |
| Both: the seasons and the saves of the story | As before |

**On an iPhone** the game on the home screen and the game in Safari keep separate storage, and only the one on the home screen gets notifications. The link opens Safari. For the home screen: add the game to it, open it from there, and paste the same link once, in the winter's menu under «حديقة أنجي».

Afterwards, in `server/pair`: `npx wrangler delete secret-garden-rehearsal`.

**Going back:** empty `server` and `push` in `pair.config.json` and publish: the shared world disappears and the rest of the game stays. The Worker's last version comes back with `npx wrangler rollback`.

**A lost phone:** see [A new phone for Anji](#a-new-phone-for-anji), and his own at the end of it.

To take it all away: `npx wrangler delete`, and empty `pair.config.json`. New story out: `node scripts/pair/announce.mjs story`.

## Checks

| What | Command |
|---|---|
| Rules, room, line, push, map (no browser) | `npx vitest run tests/winter` |
| Two browsers: the one link, a device without it, letters, moving, one car, a broken line | `npx vitest run tests/browser/duo.browser.test.js` |
| Two browsers: invitations, a mission, snow, chapters, location | `npx vitest run tests/browser/duo-play.browser.test.js` |
| Two browsers: a bench, a gift, her driving, `wires`, `star`, a broken line | `npx vitest run tests/browser/duo-more.browser.test.js` |
| Two browsers: the link opened twice, a slow room, the full-screen phone, its keyboard, the marks under a letter | `npx vitest run tests/browser/duo-phone.browser.test.js` |
| Two browsers: his panel, from the hidden place in the settings to the password, a forgotten one, and the link | `npx vitest run tests/browser/duo-panel.browser.test.js` |
| The door, a new phone, a lost phone, the sealed copy (no browser) | `npx vitest run tests/winter/door.test.js` |
| Two browsers: his page of the door, a stranger, a lost phone, her game back on a new one | `npx vitest run tests/browser/duo-door.browser.test.js` |
| Two browsers: forty unread letters, no network, taking back, a letter during a press, questions of the browser left unanswered, Back, focus, nine screen sizes | `npx vitest run tests/browser/duo-pocket.browser.test.js` |
| The setup script and the rehearsal, with a pretended Cloudflare: success, failure, interruption, recovery | `npx vitest run tests/winter/setup.test.js` |
| Two browsers: each one's own save after every way out | `npx vitest run tests/browser/duo-save.browser.test.js` |
| Frame rate, traffic and memory, alone and together | `node scripts/pair/measure.mjs` |
| Any of the suites for two browsers in WebKit, the engine of every iPhone | set `PAIR_BROWSER=webkit` first |
| The real Worker in Cloudflare's own engine, on this computer (needs `npm install` in `server/pair`) | `node scripts/pair/engine-check.mjs` |
| The built site: the one link with Ryan away, a week later, twice and on two phones; its policy and its worker | `node scripts/pair/dist-check.mjs` |

Notifications: Android and desktop browsers can show them with the page closed; an iPhone only after the game is added to the home screen (iOS 16.4 or later). Delivery to a closed browser depends on the phone and on the browser's own push service.
