# Two people, one winter

How Ryan's device and Anji's device enter the same world. The game stays one game: nothing here is a second map, a second story or a second save.

**The public game and the private world are two different things.** The address of the game is public: anybody who opens it plays the story alone, on their own save. The shared world is for two devices, and the address opens nothing of it. A visitor can ask for a link, which shows a line on Ryan's screen. Whatever else a visitor's device sends (a guess at the code, at a link, at a sign-in) is refused, and no answer says whether a pair exists.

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
3. **Pairing.** The invitation's secret stands after `#` in the link, so it reaches no server log. It works once and for 30 minutes. She types nothing: her yes spends the link, and then he says yes to her device from his panel. The link carries a fingerprint of his keys, so her device accepts no others, and her device proves with the link's secret that its keys came from whoever holds the link, so the server cannot put its own in between. What a link cannot prove is who opened it. For that both screens show the same six digits, worked out from both devices' keys and a value his device signs for hers. Comparing them by voice is his choice and the page suggests it. His device pairs only with the keys he pressed yes to. At most three devices may try one invitation.
   *Changed on 2026-12-25:* the digits used to be typed on his device. A press is easier and proves less: if a link was taken on its way and he presses yes without asking her, the wrong device is in. She would notice at once (her link is «used»), and he shuts it out from the panel.
4. **No accounts and no session tokens.** Each device holds a signing key that cannot be exported, and signs the server's fresh question at every connection.
   **Ryan's panel** has a password on top of that, so that somebody holding his phone cannot invite, let a phone in, or end the pair. He chooses it on his device; what is sent is a key stretched from it (PBKDF2-SHA-256, 600,000 rounds), and the room keeps only the hash of that key. The room itself refuses `invite`, `approve` and `unpair` on a line that has not given it in the last 30 minutes. Five wrong ones shut the panel for 15 minutes, and that count is stored. Forgotten: the owner's code clears it, and nothing else changes. One order does not wait for the password in the room: shutting out her lost phone, because it may be given without a line and carries his device's signature. The page offers it only inside the open panel.
5. **Private words** are sealed with HPKE (RFC 9180, authenticated mode) by a maintained library. The server holds a sealed letter until it is delivered, at most 30 days, then deletes it. History lives on the two devices. Limit: no forward secrecy, so whoever takes an unlocked device can read what is on it.
6. **Real location** is sealed the same way, passed on only while its owner's switch is on, and never stored. The yes lives in the open page: closing it, losing the line, opening a second page or pressing stop ends it, a new line needs a new yes, and the server cannot switch it on. The game's own "nearby" uses game coordinates only.
7. **The real map** is drawn from the OpenStreetMap roads already in the game. No map company learns where anybody stands.
8. **Who decides.** Each device owns its own body and the car it drives. The server owns everything two people could disagree about: seats, invitations, mission steps, scores. Every such move carries an id, so a repeated one counts once.
9. **Chapters together** are a live follow-along (`duo/watch.js`). One plays, in their own save. The other's device rebuilds the same scene in 3D from what arrives ten times a second (people, cars, camera, words, objectives, sky), says what they would choose, and can send the hints. The one who plays decides. The companion's save is never written. A chapter agreed on while one is outside begins when both are in the world. Limit: a few props that a scene builds by hand (the van's load, for instance) are not drawn on the companion's side.

10. **Each one's own winter** is put aside on entering and put back on leaving: place, hour, weather, cars, a half-played chapter, the story phone's promises. Whoever came in from the opening menu goes back to it.
11. **Nothing is done to anybody.** A game, a gift, a ride, a plan or a chapter waits for the other's yes, and each can be switched off.

## How each chapter is for two

| Kind | Chapters |
|---|---|
| Watched together, quiet | `dawn` `weight` `here` `newyear` `calm` |
| One plays, the other advises, votes and holds the hints | `back` `lanterns` `boot` `market` `dark` `storm` `count` `jojo` `prints` `feast` `boxes` `chain` |
| Made for two, cannot be finished alone | the missions `halves` `wires` `star` `road` |

## What the server can see

That two devices exist, when they are online, game positions, mission steps, message sizes and times, and the push address each browser gave. Not letters, not real places, not photographs. While a chapter is followed together, the lines of the story that the scene shows and the choices made in it pass through the room unsealed, and are not kept.

## The invitation, step by step

0. Once, on Ryan's device: the game's settings, five taps on the last line («لعبة شخصية مصنوعة بحب…»), the owner's code, and a password of his own for the panel. From then on his settings show «لوحة ريان». No other device shows it. Hiding it is for quiet and protects nothing by itself: the code of the game is public, and the room is what refuses.
1. In «لوحة ريان» he presses «ادعو أنجي» and shares or copies the link. It works once, for 30 minutes.
2. She opens it and sees who invites her and what it is. Looking spends nothing, and the page asks the browser for nothing.
3. «لا، شكراً» ends the invitation and he is told. «أقبل الدعوة» makes her device's key. The link is spent at that moment, by her yes,
   and she has nothing more to do: her page waits, and opens by itself.
4. He presses «موافق، اربط جهازها» in his panel, within ten minutes. Only then are the two paired, and only then does his device say she accepted.
   A link that was declined, cancelled, used or older than 30 minutes is refused by the room.
5. Her welcome page offers notifications and real location, each with its own button, each optional. Allowing location shares it with nobody: sharing is a separate switch, off every time the page is opened.

## The door

The room asks every line which device it is, and answers these from Ryan's device only. The page of the other one does not show them, and the room refuses them if they are sent anyway.

| Only Ryan | Only Anji | Both |
|---|---|---|
| Invite, cancel an invitation, say yes to a device | Ask him for a link for a new phone | Everything in the world: walk, drive, write, plan, play, give, accept, refuse |
| Let a new phone take her seat | Leave with her own phone (her seat stays) | Their own notifications, location and status |
| Shut her phone out | | Their own copy: on, off, restore |
| End the pair, or start again with the owner's code | | |

His control ends at the door. Nothing she does inside waits for his yes, and nothing inside tells him more than it tells her.

## A new phone for Anji

1. She presses «اطلبي رابط من ريان», on the old phone or on the new one. He sees the request in «لوحة ريان», and a notification if he allowed them. A request from an unpaired device says so: anybody who opens the game can send one, so he checks with her by voice. «مو هي» silences requests from devices that are not paired for a day. What her own phone asked is never covered by what a stranger asks.
2. He makes a link for her new phone. The old phone goes on working.
3. She accepts on the new one and he presses yes to it. At that moment the old phone is shut out, on the line it has open too.
4. Letters the old phone had already sent are first written down on his device. Then the new phone takes the seat: same Anji, same shared world, missions, plans and gifts. His device, keys and save are not touched.
5. The new phone finds the sealed copy and asks her before it brings anything back.

A letter names the phone it was sealed for. One that leaves his device while the seat changes hands is refused by the room, sealed again, and only then sent. If anything stops in the middle (his page, the room), the move goes on when one of them is back.

**Shutting a phone out** («اقفل تلفونها») does the same without waiting for a new one. The order is signed by his device and kept there until the room has carried it out: with no line the page says «بعده ما انقفل», and it goes out by itself with the next line. From then on:

| | |
|---|---|
| Sign-in and open lines | Refused and closed. The keys of that phone are remembered as shut out, so a copy of them opens nothing and cannot answer a new invitation |
| Notifications | Its push address is deleted |
| Location | Any sharing ends, on both sides. A new phone starts with it off |
| On the phone itself | When it next reaches the room it erases its keys and letters, after checking that the order carries his signature: the room cannot order that by itself. **A phone that never goes online again keeps what is on it:** its screen lock is what protects that |
| What he writes meanwhile | Waits on his device and is sealed for the new phone |

**For a lost phone, lock first and invite after.** After an ordinary move the old phone is assumed to be in her hands: it loses its key and the line, and its letters stay on it until she presses the button that wipes them.

**His own lost phone:** on the new one he opens the settings, taps the last line five times, types the owner's code and ticks «انقل ريان لهذا الجهاز». He chooses a new password for the panel. The old one is shut out and the pair ends, because her phone must agree to his new keys: he sends her a link once more. His copy comes back with the key her phone keeps.

## The copy of a save

A save lives in the browser of one phone. So that a lost phone does not take it along, each device puts a sealed copy in the room.

```
 her phone                         the room                     his phone
 key made here ── sealed copy ───▶ keeps the copy, no key
              └── the key, sealed for his phone as a letter is ──▶ keeps the key, cannot ask for the copy
 new phone    ◀── the copy ───────                         ◀────── gives the key back, sealed for the new phone
```

- **Sealing:** AES-256-GCM with a key stretched by HKDF-SHA-256 from 160 random bits, both from the browser. Whose copy it is and which part are bound into it, so hers does not open as his.
- **When:** while the winter is open and online: at most every three minutes, within one when a letter came or went, and by «انسخ هسه». Only when something changed.
- **It is on by default,** and the invitation says so before she accepts. Switching it off deletes the room's copies.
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

**Limits, plainly.** The room could hand back an older copy than the newest; the date is shown before restoring. Whoever holds both the room's storage and his unlocked phone could open hers. Both phones lost and no key on paper: the copy cannot be opened by anybody. «وصلت» and «انقرت» are passed on by the room and are not signed, so a dishonest room could show them too early; it cannot read, invent or take back a letter. A stranger with a script could use up the free plan's daily requests and make the shared world unreachable for the rest of that day; the game alone is not affected.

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

**Tried on Cloudflare's own servers** (2026-12-25, in a rehearsal, with browsers on one computer): invitations made, replaced, cancelled, declined and used up, a wrong number (typed then), a third device, letters over a broken line, a restart of the room, a phone shut out and a new one with her game, Edge paired with WebKit, and one notification to Edge with its page closed. **Not tried yet:** two real phones, an iPhone, a notification on a phone.

### The rehearsal

A phone needs a page with https, and the real room listens to the published game only. `node scripts/pair/rehearse.mjs` (after step 2 above) puts a second Worker, `secret-garden-rehearsal`, in the same free account: the same room code and the same built game on one temporary address, with its own keys, code and storage. It touches neither the published game nor the real room nor any file of the project. It is for trying, not for sending to anybody else, and the pair made there ends with it.

| On the two phones | Expected |
|---|---|
| Ryan: the settings, five taps on the last line, the code, a password; then «ادعو أنجي», sends the link | One link, 30 minutes |
| Anji: opens it and accepts. Ryan looks at his panel | The same six digits on both phones, and nobody is paired yet |
| Ryan: «موافق، اربط جهازها» | «أنجي قبلت دعوتك» appears only now |
| Ryan: closes the game, opens «لوحة ريان» again, types a wrong password, then the right one | Nothing of the panel is shown before the right one |
| Open the same link on a third device | «الرابط انتهى أو انستعمل» |
| A letter each way; then one with the other phone locked, and one in flight mode | Each arrives once, with honest marks |
| Both enter the world, walk, one shared activity; one phone loses its network and comes back | Both are there again |
| Notifications: allow, close the page, send a letter. iPhone: add to the home screen first | One knock, without the words |
| Location: allow it, look at the other phone | Nothing is shared until «شارك موقعي» |
| Ryan: «اقفل تلفونها» | Her phone is out at once |
| Both: the seasons and the saves of the story | As before |

**On an iPhone, choose the place first.** The game on the home screen and the game in Safari keep separate storage, so a pair made in one is not there in the other, and only the one on the home screen gets notifications. Add the game to the home screen, open it from there, and paste the link: «إحنا» → «عندي رابط دعوة». Pressing the link in a chat opens the browser instead.

Afterwards, in `server/pair`: `npx wrangler delete secret-garden-rehearsal`.

**Going back:** empty `server` and `push` in `pair.config.json` and publish: the shared world disappears and the rest of the game stays. The Worker's last version comes back with `npx wrangler rollback`.

**A lost phone:** see [A new phone for Anji](#a-new-phone-for-anji), and his own at the end of it.

To take it all away: `npx wrangler delete`, and empty `pair.config.json`. New story out: `node scripts/pair/announce.mjs story`.

## Checks

| What | Command |
|---|---|
| Rules, room, line, push, map (no browser) | `npx vitest run tests/winter` |
| Two browsers: pairing, third device, letters, moving, one car, a broken line | `npx vitest run tests/browser/duo.browser.test.js` |
| Two browsers: invitations, a mission, snow, chapters, location | `npx vitest run tests/browser/duo-play.browser.test.js` |
| Two browsers: a bench, a gift, her driving, `wires`, `star`, a broken line | `npx vitest run tests/browser/duo-more.browser.test.js` |
| Two browsers: the invitation, her no, the full-screen phone, its keyboard, the marks under a letter | `npx vitest run tests/browser/duo-phone.browser.test.js` |
| Two browsers: his panel, from the hidden place in the settings to the password, a forgotten one, and his yes | `npx vitest run tests/browser/duo-panel.browser.test.js` |
| The door, a new phone, a lost phone, the sealed copy (no browser) | `npx vitest run tests/winter/door.test.js` |
| Two browsers: his page of the door, a stranger's request, a lost phone, her game back on a new one | `npx vitest run tests/browser/duo-door.browser.test.js` |
| Two browsers: forty unread letters, no network, taking back, questions of the browser left unanswered, Back, focus, nine screen sizes | `npx vitest run tests/browser/duo-pocket.browser.test.js` |
| The setup script and the rehearsal, with a pretended Cloudflare: success, failure, interruption, recovery | `npx vitest run tests/winter/setup.test.js` |
| Two browsers: each one's own save after every way out | `npx vitest run tests/browser/duo-save.browser.test.js` |
| Frame rate, traffic and memory, alone and together | `node scripts/pair/measure.mjs` |
| Any of the suites for two browsers in WebKit, the engine of every iPhone | set `PAIR_BROWSER=webkit` first |
| The real Worker in Cloudflare's own engine, on this computer (needs `npm install` in `server/pair`) | `node scripts/pair/engine-check.mjs` |
| The built site with two devices, its policy and its worker | `node scripts/pair/dist-check.mjs` |

Notifications: Android and desktop browsers can show them with the page closed; an iPhone only after the game is added to the home screen (iOS 16.4 or later). Delivery to a closed browser depends on the phone and on the browser's own push service.
