# «سوة»: missions for two devices, and the drift track

Sixteen missions in four arcs that take two people on two devices, a track to slide on in three ways, and four booths beside it. All of it is optional: no story, ending, chapter or earlier mission asks for any of it, and none was changed.

## What is really between the devices

Nothing new runs on a server. The room the two already share carries it, with its two places, its keys and its rules as they were (`server/pair` and the rules of the room are untouched).

- **Agreeing.** One asks for a mission (`act {do:'plan', k:'story', place:'garden', id}`), the other says yes, and the room's own document then holds `scene {id, lead, at, n}`. Closing the page and opening it again finds the same scene.
- **Playing.** Acts travel over the live line (`L.scene`). `coop/sync.js` gives each an id; the device of the one who asked (the lead) puts them in one order, numbers them and sends them back; both run the same pure rules (`coop/logic.js`). What comes twice is dropped, what comes early waits, what is missing is asked for, and a device that knows nothing is given the whole state.
- **Being there.** «متصل» is said only while the other device answers. When it does not, the panel says so, nothing that needs both can be pressed, no time runs, and the state stays. When it is back both go on where they were.
- **Resuming.** Each device keeps the last state of an open mission in its own save (`w.coop.at`). The newer one wins, by its number, within the same run.
- **Not both present:** none of the sixteen can be ended by one person. That is tested by pressing everything there is, alone.
- The riddle is laid out from a seed on both devices, so both devices *hold* the whole answer; each *shows* only its half. This is a game between two people who want to play, not a secret.
- An older version of the game on the other device (`SPEAKS < 3`) is told apart before asking: the page says that the other one has to close and open the game first.

## The missions

| Arc | Id | Ryan | Anji | Why it takes two |
|---|---|---|---|---|
| Lighthouse | `coLens` | knows the order of the colours, Snooki digs | knows the marks, holds the lantern | halves of one map |
| | `coMirrors` | turns the mirrors, cannot see the light | sees the light, chooses the window | hands here, eyes there |
| | `coTones` | plays what she hears | plays what he hears | each hears the other's part (also as heights, for no sound) |
| | `coBeacon` | pumps, knows the limit | reads the gauge, locks it | then lenses crosswise, then the spark together |
| Workshop | `coPlan` | the shapes | the colours | a torn plan in three drawings of three, four and five parts, by turns |
| | `coPipes` | turns the taps, knows the marks | pumps, sees the level | |
| | `coCrate` | pulls right and left, sees half the holes | pulls forward and back, sees the other half | |
| | `coLaunch` | panel, then manual | manual, then panel | then both start it at zero |
| Festival | `coBaskets` | gathers what she describes | gathers what he describes | each has the other's list, twice, the second longer |
| | `coParade` | flag, chooses the way | bell and table, waves | the roles change on the way |
| | `coCannon` | angle, wind | power, distance | half the sum each |
| | `coFestival` | sign, mirror, tune, ribbon | the same from the other side | one of each kind learned before |
| Snooky's valley | `coBridge` | levers 1, 3, 5; sees some planks and which ropes hers pull | levers 2, 4, 6; the other planks and his ropes | three bridges, never level by the levers of one alone |
| | `coSignal` | by turns: the book of signs, or the lantern that blinks | the other one of the two | long and short, and a colour that changes the meaning |
| | `coGuide` | the map with drifts, bones and the way home; whistles Snooky forward | where he stands and looks, turns him by a clap | then they change places |
| | `coSled` | sees what comes on her side, lifts his own | sees what comes on his side, lifts hers | carry, a bridge on the way, carry |

A slip never takes back what was won. Pressing together has five seconds of room and more for a slow line. A wrong lift on the sled puts it back one step, never to the start. Hints: the first at once, the second after 35 s, the third after 45 s more; none says the answer.

## Leaving, giving up, playing again

- **Leave** («اطلع واحفظ», in the panel and in the pause menu) ends the mission for both. Both keep the place. The other one is told by a word on the screen and a message in the telephone, and nothing waits.
- **Give up** («ألغي المهمة») is asked twice. It throws away only one's own half-done state; what the other device kept stays there, what was finished stays finished.
- **Again**: a finished mission can be played from the list as often as they like. It pays once, and no badge asks for a second time.

## The track («حلبة ديل الثعلب»)

`drift/track.js` is the line, the walls and the corners; `score.js` what a slide is worth (angle, speed, the good line, smoothness, how long it holds; a touch loses the open chain; spinning, crawling, wiggling and driving backwards are worth nothing); `place.js` what is seen, loaded only when somebody comes near or asks for it. Cars slide only here: elsewhere `vehicles/drive.js` drives as before.

- **Alone**: two laps, with keys or two thumbs, `R` or the button puts the car back.
- **Duel** (`coDuel`): by turns, the same laps, the same golden corner. The other one watches the car as it really drives.
- **Together** (`coRelay`): four laps by turns towards one goal; the one who watches knows which corner counts double, the one who drives does not; each has to bring a share.

The two are never on the track at the same moment. The room carries places of people and single cars well, and not two cars touching each other, so it is not claimed.

Booths: the ghost of one's own best lap, the hunt (three things under the snow), three riddles for the camera, Barghi's heater, and the dance. What they give is worn on one's own car, on one's own device (the other device draws that car plain), and bought with nothing.

## What is kept

`snooki-game:w1` stays version 1. Two optional keys: `w.coop {done, paid, at, badges, last}` and `w.drift {best, ghost, style, plays, paid}`. An older save has neither and opens as it was; an older game keeps them untouched. «بداية جديدة» leaves both (and `trail`) in place.

## Tests

| | What | Where |
|---|---|---|
| Rules and line | 200 beginnings of every mission; one alone cannot; a line that loses, doubles, mixes and breaks; reload in the middle; old, future and foreign events; saves | `tests/winter/coop.test.js` |
| Two pages over the real room | every mission to its end, break and return, reload, retry, slips, both kinds of driving | `tests/browser/duo-coop*.browser.test.js` |
| Track and booths | two drivers on a table; the page with keys, on a telephone, every booth | `tests/winter/drift.test.js`, `tests/browser/drift.browser.test.js` |

These are two browsers on one computer with a local copy of the room, on Edge and on WebKit. Real telephones have not been tried.

## What the independent readings found, and what was done

| Found | Done | Held by |
|---|---|---|
| A mission agreed to while one was in the house left them in the house, unable to do their part | taken outside first, also from a bench | `duo-coop-more` |
| A break at the very last act: one was paid, the other lost the end | the end is also taken from the whole state; the room is closed only after the other device has it | `coop.test`, `duo-coop` |
| A new mission agreed to while one was open left both waiting for good | the open one is put away, kept, and the new one begins | `duo-coop-more` |
| A page behind another one still answered and was called connected | a page that is not being drawn does not answer | `coop.test` |
| Strange values in a state from the other device were kept | what is laid out must match the seed, the rest has bounds | `coop.test` |
| The third picture of a riddle did not count in the album | the riddle is told last, after the picture is written | `drift.browser` |
| The pause hid a touch and gave metres for nothing | a car that still rolls is still counted | `drift.browser` |
| The heater's hint mostly pointed at a tile that was right | it names the first wrong tile of the way | `drift.test` |
| A riddle or a hunt went on into a story | it ends there, and choosing it again puts it away | `drift.browser` |
| The dance did not hear the arrows after «يلا» | the focus goes to the steps | `drift.browser` |
| A break after a relay that was too short: the longer relay was refused as strange, and both waited for good | two laps more for each time are expected | `coop.test` |
| The end was not written down until the panel was closed: a crash in between lost it on that device | it is written the moment it happens | `duo-coop` |
| An invitation nobody answered in time stood in the way of a new one | past its time it is no question any more | `missions.browser` |
| The lead could close the end before the other device had it | a moment's wait, fifteen seconds at most | `duo-coop` |
| Numbers below nothing, and keys the game does not know, were taken from the other device | each has two bounds, unknown keys are left out | `coop.test` |
| Settling again laid a bridge or mirrors out each time (up to 0.3 s) | the last one is kept | `coop.test` |
| A page opened anew at the very end held the end, and lost it when the other one closed the room before it could be shown | what is held is written, shown or not | `duo-coop` |
| The lead's wait for the other device was skipped when the lead's own line was down | it goes by the scene, not by the line | `duo-coop` |
| Both pressed «نكمّل» at once: one was told to wait and had no page any more | asking for what is asked already is agreeing | `missions.browser` |
| Rounds tried again in the middle, a counter past the end of its list, an end in the first part, a number in the hundreds of millions: taken from the other device | refused | `coop.test` |
| A car that was called showed its owner in the seat for a moment on the other device, and could be sent back to where it stood | a seat taken from far away is not shown at once; taking and leaving is one act | `missions.browser` |

Known and left: a duel and a relay are by turns; circling in one corner can bring points, and no medal without the whole round; `coPlan`, `coLaunch` and `coTones` can be guessed by one person with much patience, because a slip costs little. A page killed in the few seconds between the end arriving and its panel coming up plays the last part again on that device. Getting into another car within the one answer of the room that a called car waits for can put one out of it again.
