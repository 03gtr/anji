# Release notes: «الشتاء اللي ما نسيناه» and one shared world

The released game stays as it is. This adds one button on its title screen, and the winter starts only when that button is pressed. Its files can come earlier: in a browser that can store the game for offline play, opening the game's page downloads the whole site in the background, also for those who never open the winter. That takes a browser with service workers that lets the site store data, and the page has to stay open until the download is done. It is about 4.6 MB, about 4.0 MB of it the winter; the version that is live now stores about 0.65 MB. The new sizes are approximate, calculated from the production files compressed with gzip.

## New in the game

- A 3D winter in القوش, الشرفية and تلسقف: seventeen chapters, dozens of activities, Ryan's six vehicles and Anji's own car, two dogs, seven dreams, its own save beside the old one.
- A phone that fills the screen: letters and calls of the story, album, camera, plans, missions, games, map, settings. Each button on it does something.
- Back goes one step at a time and never leaves the winter from inside the phone.

## New for the two devices, once the room is online

The part below is built and tested on one computer. It is hidden from the published game for as long as `pair.config.json` is empty, and it is **not live** until the owner has put the room online ([TOGETHER.md](TOGETHER.md)).

- Pairing by a link that works once for 30 minutes, with a yes or a no, confirmed by six digits.
- The door is Ryan's: he alone invites, lets in a new phone, shuts out a lost one or ends the pair. Inside, Anji asks nobody.
- A new phone for Anji keeps her seat, and her game comes back from a sealed copy the room cannot open. What does not come back is listed in [TOGETHER.md](TOGETHER.md#the-copy-of-a-save).
- Letters sealed on the device, with honest marks under them: waiting, sent, arrived, opened.
- Being in the world together: one seat each, missions for two, gifts, invitations, availability.
- Notifications that never carry the words of a letter.

## Not proved yet

| What | Why |
|---|---|
| The room on Cloudflare's own servers | Waits for the owner's sign-in. The same Worker runs in Cloudflare's engine on this computer |
| Two real phones, an iPhone, Arabic keyboards of real phones | The suites for two devices run in Edge and in Playwright's WebKit on a computer only |
| A notification from a real push service | Needs the room online |
| The eight 3D suites on GitHub's machines | The suites are set up to be skipped where there is no graphics card (`tests/browser/lib-gl.js`), which is expected on GitHub's machines. **This has not been verified on GitHub yet**; it was rehearsed on one computer with the processor drawing, where the game gets 1.6 frames a second instead of 60 and slows down with it. If they are not skipped there, they may fail and stop the publication; the live site then stays as it is. They have to pass on a computer with a card before every release. The unit tests of the winter and of the room are part of the run on GitHub |

## Going back

- Only the shared world: empty `server` and `push` in `pair.config.json` and publish. Letters already on the two devices stay there.
- Everything: `git revert <sha>` of the squashed commit on `main` (no `-m`: it is not a merge commit), or the Revert button of its pull request, and let Pages publish. That runs the whole test suite again; the last publication took about an hour. The old game's saves are not touched by the winter in either direction.
