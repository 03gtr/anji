# Living Adventure, phase B: design

## Shape

```
engine/input ─► play/core ─► actors/motion (rules) ─► actors/human + plant (body, feet)
                   │
free world ────────┼─► play/fight ──► play/spar (rules)       ┐
                   ├─► play/pranks                            │ every one of them ends when the
                   ├─► play/quests ─► play/quests-data        │ free world ends, and leaves
                   ├─► play/wonders, play/wits, play/wear     │ nothing behind
                   └─► play/grow (points, levels, feats)      ┘
two devices ──► duo/bouts: over the agreed "scene" of the room, server unchanged
phone ──► ui/phone + ui/phone-apps ─► play/feed, play/real
```

Rules are pure files without picture, clock or network, and are tested alone. What draws them holds no rules.

## Movement

States: idle, walk, brisk, run, sprint, jump, fall, land, vault, tumble. A foot that stands is locked to the ground. Ryan and Anji have different gaits, speeds, jumps, specials and joys. Railings always hold; low things are vaulted at a run. Jumping and vaulting belong to the open world: in a chapter a fence is a fence.

## Play-fighting

Nobody is hurt: a blow takes *poise*, which returns. Breath limits how much one can do at once, spark fills the special. Light (three in a row), heavy, dodge, block (thrown back when it comes at the right moment), grab with three throws. Two downs decide. With somebody who has not agreed it is a swing at the air.

## For two

A plan, a yes, a scene. The device of the one who was hit says what the blow did. Leaving, a lost line, a car, a chapter: over for both. Offered only when both games know it (`p1.2`).

## Tasks

Types: side, exploring, riddle, timed, secret, pranks, ring, between you, for two, outside the game. Every step is saved when done. Each hero has their own list. A task never changes the story.

## Save

New parts `grow`, `quests`, `feed` beside the old ones, cleaned on reading; no version change. An older game keeps them untouched.

## Screens

Computer: keys can be changed in the settings. Phone: walking pads (run, jump, hit, call, act, pranks); in a bout six pads replace them. One bar on top in a bout, everything else out of the way.

## Tests

Rules in Node; screens in Edge and WebKit; two real browser profiles with the real room for everything for two. Still needed by hand: two real phones.
