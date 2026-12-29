# Living Adventure, phase A: what was there

Measured on 2026-12-29 on the published build (`main` `f9afccf`), before any change. Computer with an Intel UHD graphics chip, Edge, 1280×720. A real phone was **not** measured.

## Performance before

| Quality | Place | Frames/s | Update | Draw calls | Triangles | Heap |
|---|---|---|---|---|---|---|
| low | garden | 58.3 | 3.2 ms | 132 | 335k | 85 MB |
| low | market | 54.4 | – | – | – | – |
| low | market, night storm | 57.4 | – | – | – | – |
| low | inside | 54.4 | – | – | – | – |
| balanced | garden | 46.6 | – | 199 | 635k | 136 MB |
| balanced | market | 59.8 | – | – | – | – |
| balanced | night storm | 54.5 | – | – | – | – |
| balanced | inside | 53.5 | – | – | – | – |

Ready after 6.8 s (low) and 7.6 s (balanced). Winter chunk 1.36 MB, whole build 6.5 MB.

### Before and after, in turn

Both versions served beside each other and measured alternately, three times each, on the same computer. Mean frames per second:

| Place | low, before | low, after | balanced, before | balanced, after |
|---|---|---|---|---|
| garden | 60.1 | 60.2 | 46.8 | 49.1 |
| market | 60.1 | 60.2 | 56.0 | 55.7 |
| market, night storm | 59.2 | 60.2 | 57.8 | 55.1 |
| inside | 60.0 | 60.1 | 60.1 | 57.0 |

On low nothing changed. On balanced the storm and the house are about 3 frames slower, the garden is not; the older version had also lowered its own resolution a little (0.88–0.98) in several of these runs and the new one had not. Winter chunk now 1.49 MB (478 kB sent), 6 more draw calls in the garden on low, 9 on balanced.

## Movement before

| What | Measured |
|---|---|
| Walk / run | 1.5–1.6 / 4.0–4.3 m/s, two steps only, no sprint |
| Foot slide | 15–52 cm per metre when starting, 14–27 turning, 64–196 stopping |
| Jump, fall, vault, recovery | none; the ground was the only height there was |
| Gait | the same for both |
| Camera when running or jumping | the same as walking |

## What was missing against the wish list

| Part | State found |
|---|---|
| Actions | interact, run, call the dogs, throw snow (only for two). No fighting, dodging, pranks |
| Tasks | chapters, activities, a village riddle, photographs: each with its own rules, no common list, no resume |
| Phone | Anji's only: messages, calls, camera, pictures, notices, map, settings. No tasks, notes or social app |
| Real contact | none |
| World | weather, day and night, dogs that find things, events by the road. No steps in the snow, no wild animals |
| Progress | none outside the story |
| For two | driving, hide and seek, tag, snow, two shared missions, chapters together |
| Settings | no own keys, no vibration, no camera speed |

## What must not be touched, and was not

Pairing, encryption, the room on the server and its rules, the two identities, chapters and their words, every older season, the save version. The room already lets a pose name of up to twelve letters and an agreed "scene" pass; everything new for two people uses only that.

## Found on the way, and corrected

- The boxing snowman stayed standing in the garden when a chapter began.
- The names in the bout's bar were never written.
- After a quick reconnect one device could stay in an activity alone.

An independent reading of the whole change, before it was sent, found these. Each is corrected; most have a test that failed or would have failed before:

- A new function had taken the name of the one that speaks while driving (`g.tell`): chapters broke at the first drive.
- The everyday conversation hid a task's own at the same person: four tasks could not be finished.
- The first to finish a race threw an error on every step until the other one arrived.
- From the second lesson on the snowman slept through it.
- Jumping worked inside chapters and could have passed their fences. It belongs to the open world now, and so do its buttons.
- Two keys that changed places went back by themselves; Ctrl and Alt could be chosen and never worked.
- A bout won by two devices counted twice, and one hero's lessons counted for the other in a shared save.
- A box that went off stayed on the device of the one who had laid it. A race could be driven.
- Many of the new texts spoke to her as to a man.

And one that only WebKit showed: in Safari on a computer a pressed button does not take the keyboard, so a new key could not be set.

Playing every chapter once more, from both sides, wide and upright, found faults that the published game has too:

- On an upright phone the picture of two people talking showed the empty middle between them. The camera now steps back until both are in it; where that is too far, it shows the one who speaks. Pictures composed by hand (a lantern, a tree) open wider there.
- Between pressing and the first word there was a second in which the player could run off and a neighbour could walk on, so the words were spoken over an empty street or wall. Whoever talks stands now.
- Two lights the story speaks of could not be seen: hers on the road (his side of "prints") and his on the hill (her side of "dawn") stood behind houses. The camera rises over the roofs for the one, the other stands higher. No word was changed.

`scripts/winter/story-check.mjs` with `W=390 H=844` plays the chapters upright; `NOTES=1` lists the lines spoken over a picture that is meant to have nobody in it, to be looked at by eye.
