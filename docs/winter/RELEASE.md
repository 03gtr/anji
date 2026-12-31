# Release notes: «الشتاء اللي ما نسيناه» and «حديقة أنجي», one shared world

The released game stays as it is. This adds one button on its title screen, and the winter starts only when that button is pressed. Its files can come earlier: in a browser that can store the game for offline play, opening the game's page downloads the whole site in the background, also for those who never open the winter. That takes a browser with service workers that lets the site store data, and the page has to stay open until the download is done. It is about 4.6 MB, about 4.0 MB of it the winter; the version that is live now stores about 0.65 MB. The new sizes are approximate, calculated from the production files compressed with gzip.

## New in the game

- A 3D winter in القوش, الشرفية and تلسقف: seventeen chapters, dozens of activities, Ryan's six vehicles and Anji's own car, two dogs, seven dreams, its own save beside the old one.
- A phone that fills the screen: letters and calls of the story, album, camera, plans, missions, games, map, settings. Each button on it does something.
- Back goes one step at a time and never leaves the winter from inside the phone.

## New for the two devices

The room is online since 2026-12-25, on Cloudflare's free plan, and `pair.config.json` names it. The game offers the part below from the first publication with that file filled in; empty, it is hidden ([TOGETHER.md](TOGETHER.md)). **Two real phones have not paired yet.**

- One private link: Ryan copies it from «لوحة ريان», hidden in the settings of his own device and opened with a password he chooses. Anji opens it and is in «حديقة أنجي», without a request, a number or his being online. The same link works until he stops it. Whoever has the link can come in with it.
- The door is Ryan's: he alone copies the link, stops it, or ends the pair. Inside, Anji asks nobody.
- A new phone for Anji keeps her seat, and her game comes back from a sealed copy the room cannot open. What does not come back is listed in [TOGETHER.md](TOGETHER.md#the-copy-of-a-save).
- Letters sealed on the device, with honest marks under them: waiting, sent, arrived, opened.
- Being in the world together: one seat each, missions for two, gifts, invitations, availability.
- Notifications that never carry the words of a letter.

## Not proved yet

| What | Why |
|---|---|
| Two real phones, an iPhone, Arabic keyboards of real phones | Everything for two devices was played in Edge and in Playwright's WebKit on a computer only |
| A notification on a phone | One went through a real push service to Edge on Windows, with the page closed. No phone has had one yet |
| Cloudflare's sleep and wake over days | The room was restarted by a new deployment, and both devices came back. Nobody has left it alone for a day |
| The 3D suites on GitHub's machines | They have no graphics card. The suites are skipped there and reported as SKIPPED with the reason, never as passed (seen in run 51525155750). They have to be played on a computer with a card before every release: `npm test` fails there when one of them is skipped |

## The gate

`npm test` plays five groups and ends with a table: passed, failed, skipped, and why.

| Group | On the owner's computer | On GitHub |
|---|---|---|
| Unit tests | must pass | must pass |
| Browser suites in Edge | must pass | must pass |
| Browser suites in WebKit | must pass | must pass before a merge (`tests.yml`, on Windows); skipped, and said so, in the run that publishes |
| 3D and two devices, on a graphics card, in Edge and in WebKit | must pass | skipped, and said so |

In a group that must pass, a skipped test counts as a failure unless its name says that it is skipped by design. `.github/workflows/tests.yml` runs the tests and the build for a pull request and can only read. `.github/workflows/deploy.yml` publishes, and only from `main`.

## Going back

- Only the shared world: empty `server` and `push` in `pair.config.json` and publish. Letters already on the two devices stay there.
- Only «ساعة المي» ([SECOND-WINTER.md](SECOND-WINTER.md)): back to `1c75bbf`, with `git revert <sha>` of its squashed commit. The books of the two stay in the save, untouched, for a later version.
- Everything: back to `913e210`, the version before this one, with `git revert <sha>` of the squashed commit on `main` (no `-m`: it is not a merge commit), or the Revert button of its pull request, and let Pages publish. That runs the whole test suite again; the last publication took about an hour. The old game's saves are not touched by the winter in either direction.
