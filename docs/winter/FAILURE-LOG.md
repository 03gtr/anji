# Failure log of this release

Every failure met on the way, what caused it, and what now keeps it from coming back. No test was deleted or loosened.

| Error | Source | Root cause | Fix | Covered by |
|---|---|---|---|---|
| `expected 43 to be ≥ 44` and a tap that did nothing | `s2-living.browser.test.js`, WebKit | The test measured a panel in the middle of its entrance animation, and tapped a floor spot a character had just walked onto | The test waits for the animation and walks near the target | Same test, same limits |
| An emote was not on screen after 1300 ms | `s2-m06.browser.test.js`, WebKit | A fixed pause against a slower engine; also fails on the published release | The test waits for the emote itself | Same test |
| Gave up after 300 s | `s2-m02.browser.test.js`, WebKit | A wall-clock limit while the player was still advancing | The limit is now "no progress" | Same test |
| A letter written while another was being sealed was never sent | `duo/link.js` `flush()` | The queue was read once, at the start | The next letter is looked up each time | `link.test.js` |
| Mission test: `road` used only one role | `duo/rules.js` | A driving step could be finished without both in one car | The room refuses with `apart` | `room.test.js` |
| The invitation box was empty after opening the link | `ui/duo.js` `draw()` | Redrawing put the old, empty value back over the new one | Only what somebody typed is kept | `duo.browser.test.js` |
| The companion saw the chapter without its road | `duo/watch.js`, `play/core.js` | The village is built around the player, and the companion's own person stood elsewhere | It is built around the picture being watched | `duo-play.browser.test.js`, photographs of both screens |
| Both stayed on the pairing page after pairing; Ryan was told "joined" when only he had signed in | `ui/duo.js` | One event for two different moments | Joined means both; then the first page opens | `duo.browser.test.js`, `scripts/pair/dist-check.mjs` |
| `connect-src 'none'` guard failed | `chat.test.js` | The shared world needs one connection, which the guard was written to forbid | The guard now allows exactly one file to open exactly one line, to the configured address, and still forbids everything else | `chat.test.js`, `dist-check.mjs` (another address is refused by the browser) |
| A forged `paired` from the server was believed | `duo/link.js` | His device took any keys the server named | Only the keys whose number he typed, once | `link.test.js` |
| The server could claim she was sharing her location | `duo/link.js` | The switch was read from the server's state | The yes is kept in the open page only | `link.test.js` |
| Strangers could fill the waiting line | `room.mjs` | One limit for everybody | A limit per address; the oldest of the most crowded address goes | `room.test.js` |
| Wrong owner codes from anywhere locked Ryan out | `room.mjs` | One counter for everybody | Counted per address; a long code is required | `room.test.js` |
| An undelivered letter could outlive its 30 days in a sleeping room | `room.mjs` | Nothing woke the room to delete it | It sets its own alarm | `room.test.js` |
| Hostile ids and plan names were passed on | `rules.js`, `ui/duo.js` | Checked as keys, not as text | Checked as text, own names only, and escaped | `room.test.js`, `link.test.js` |
| Letters were lost when the keys had changed | `duo/link.js` | Acknowledged before they could be read | Not acknowledged until they can be | `link.test.js` |
| The number could be replayed by a dishonest server | `duo/link.js` | It depended on nothing his device had signed | A value signed by his device for hers | `link.test.js` |
| Leaving the shared world could write its place into the solo save | `duo/world.js` | The save ran before she was back | The kept state is written first, and held until she stands where she was | `duo-save.browser.test.js` |
| A chapter agreed on while one was outside never began | `duo/watch.js` | It listened only at the moment of the yes | Both join when both are there | `duo-save.browser.test.js` |
| After a restart a new chapter was taken for an old one | `duo/rules.js` | The chapter number started again | A number that only grows, kept with the room | `duo-save.browser.test.js` |
| `Stopped: stopped` when a chapter began during arrival | `duo/watch.js` | It cut into the arrival | It waits until she has arrived | `duo-save.browser.test.js` |
| `Close received after close` | `server/pair/host.mjs` (local test host only) | It answered a goodbye it had said itself | Said once | `duo-save.browser.test.js` |
| 9 of 10 tests failed with `Target crashed` | `duo-play.browser.test.js` | Three pairs of 3D browsers at once were more than this machine holds, and the time limit closed them | Two-device suites run one after the other; alone: 10 of 10 | How it is run |
| `rain: over 150 s` in the activity check, about one run in five | `play/core.js` | A car driven off the street could wedge itself between walls and get out neither forwards nor back (17 of 900 blind crashes; at the lookout it moved less than a metre) | After nine seconds of real trying in one spot the car stands on the nearest street again; 900 of 900 get out | `winter.browser.test.js`, "a car wedged between walls"; fails without the fix |
| `tap point 398,547 is on the canvas: expected false to be true` | `companions.browser.test.js` | With three suites at once the camera was still moving after the fixed 1.5 s, so the point lay outside a 390-wide screen; the game was right | The test waits until the camera has stopped | The same suite, 6 of 6 |
| `waitForFunction: Timeout 30000ms` while walking in chapter 04 (WebKit) | `final-arc.browser.test.js` | Three browsers at once slowed WebKit's frames, and she walks by frames; alone it passes, 8 of 8 | None needed; the release run does one suite at a time | The same suite |
| `الدفتر is on top: expected false to be true` stopped a publication | `ui/content-notice.js` | The "new places" card stayed above every menu that opened while it was up, and covered the journal's tabs; in the published game too | It goes away unanswered while a menu is open and comes back after | `s2-resume.test.js`, `journal.browser.test.js` |
| He still saw her in the game after she had closed it, about one time in three (WebKit) | `duo-phone.browser.test.js` | The test killed the page at once after leaving it, and the goodbye on its way died with it; left alone, WebKit closes the line itself, 20 of 20 | The page is killed only after he has seen her go | Same test |
| The stealth of `s2-m04` ended before she arrived | `s2-m04.browser.test.js`, WebKit | A limit of 2400 looks; WebKit needs about 1250 alone, and more where frames are slower | The limit is now "no progress", and a failure says how far she came | Same test |

## Skipped on purpose

| What | Why |
|---|---|
| Final-arc chapters 01 to 03 in WebKit | Written for Edge only; the later ones run in both |
| The graphics-memory check in Edge | It measures a WebKit limit |
