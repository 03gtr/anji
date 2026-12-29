# Outside the game: calls, messages, TikTok

Read from the official pages on 2026-12-29. Nothing here was tried on a real phone.

## 1. TikTok official integration: not built

| Wish | What the official pages say | Decision |
|---|---|---|
| Sign in with TikTok (Login Kit) | needs a registered and reviewed app and a client secret on a server; apps for private use are not accepted | not possible for this game |
| TikTok's own site inside the phone | the site refuses to be shown inside another page | not possible |
| Notices, messages, followers, pinned videos | no public interface for them | not possible |
| Posting from the game | Content Posting API needs the same reviewed app | not possible |
| One video in a frame (Embed Player) | official, no key; the page then contacts TikTok, and the page policy must allow its frame | possible, **waits for the owner's explicit yes** |

## 2. Link out: built

A plain link to `https://www.tiktok.com/`, in a new tab, labelled as outside the game, without a logo. The game gets nothing back. Whether the phone opens the app or the browser is up to the phone and is untested.

## 3. Social app inside the game: built, fiction

«لمّة» is the village's own app: written posts by written people that follow what happened in the game, and the player's own pictures from the album. Nothing leaves the device. It carries no other company's name or look.

## Calls and messages to the real person

| Way | What is certain | What is not |
|---|---|---|
| `tel:` | an iPhone asks before it dials and refuses `*` and `#` | what happens on a device without a phone app |
| `sms:` | opens the message app; without a number the person is chosen there | Apple does not promise that a prepared text arrives, so "copy the text" is always beside it |
| Share sheet | only after a press, only on HTTPS | which app was chosen is never told |

The game never dials or sends, never asks for the address book, never keeps the number, and never claims to know that a call took place. The task is done when the player says so, and "not today" costs nothing.

Pages read: developer.tiktok.com (login-kit-web, embed-player, share-kit, content-posting-api, app-review-guidelines), MDN (Navigator/share, a, Notification/requestPermission), RFC 5724, Apple URL Scheme Reference (Phone Links, SMS Links).
