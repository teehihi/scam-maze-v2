# Room 607 · Alex motion rehearsal

This development-only entry plays an **unapproved adult male timing proxy**. The available
recording script establishes the character's age and role. It does not establish an approved
face, haircut, build or wardrobe. Keep this fixture out of the production asset graph.
See [asset provenance, rights and rebuild instructions](./SOURCES.md).

## Review

Use the repository's Node and pnpm versions. From the repository root run

```sh
pnpm install --frozen-lockfile
pnpm --filter @scammaze/game dev
```

Open [the rehearsal](http://localhost:5174/dev/alex-bed/?still) or
[the Vietnamese version](http://localhost:5174/dev/alex-bed/?lang=vi&still).
The regular game starts at the main menu. New Game must **not** load this fixture.
The rehearsal uses Room v2's actual `buildApartment` geometry in local metres, its practical
lights and additional review lights. Street light is a dry night-time light study on a neutral
background with a copy of the bed for support. It does not load the street or drive a mission.

- Use Play, Restart and Test skip, or scrub the time control with the mouse, Home and End.
- Switch between Home and Campus at any time. Skeleton shows the joints without the line
  from the world origin to the pelvis. Face follows the head through the final eye closure.
- [Footwork 3/4](http://localhost:5174/dev/alex-bed/?lang=vi&still&view=steps) follows the
  approach from the window side. Play at normal speed, then scrub from 2.65 to 4.36 s.
  The camera holds during the stop. Switch to Room 607 for the opposite view of the mattress.
- Use `?bedside&still` for a stopped entry at the bed or `?t=7.4&outfit=campus&bones`
  to inspect the staggered leg lift. The default view is the three-quarter room camera.
- Use `?lang=vi&speech=thesisStart&view=front&outfit=campus` and press Play for the
  recorded Vietnamese M01 line. Switch to `angle` for the 35° view. Play, pause,
  seek and restart use the audio element's clock. Pausing seals the mouth while
  preserving the gaze and blink at the selected sample. Scrub to 2.8 s for the
  glance during the breath and 3.5 s for the return. Reset releases the expression.
  This separate rehearsal leaves the game voice player and bed callbacks alone.
  The host can call `take.setSpeech(track, seconds, paused)`. Call `take.setSpeech()`
  when listening, interrupted or without a matching track. Only the stationary
  presentation borrows the eyes. The bed take retains its own authored blinks.
  Only the Vietnamese thesis line has fitted keys. The new controls reuse the
  project-authored viseme sampler and Alex's own lip morph and oral lining. The
  teeth and tongue are generated locally. No third-party mouth mesh or animation
  is used by Alex. The nose correction affects the relative jaw target on a
  temporary geometry copy. Eye motion rotates each globe about its own centre.
  The original geometry is restored on reset and the copies are released on disposal.
- In the speech view, watch the glance and brief concern on the breath at 2.8 s.
  The last phrase, “Mình làm được mà.”, brings a small smile at 4.1 s. Append
  `&expression=off` for the same recording with the original speech and gaze alone.
- Use `?lang=vi&expression=demo&view=front&outfit=campus` for a silent range check.
  Scrub to 1.2, 3.8, 6.4 and 9.0 seconds for joy, sadness, anger and surprise.
  Each returns to neutral before the next. Switch to `angle` or pause for a closer
  view. Restart releases all four poses.
- The optional stationary `take.setExpression({ joy: .5 })` call follows
  `take.setSpeech(...)` for the same time sample. Each mix accepts `joy`,
  `sadness`, `anger` and `surprise` from 0 to 1. Each optional `brows` or
  `cheeks` mix overrides that part of the face independently. Cheeks include
  the lids, and a full blink always takes priority. Pass an empty mix or call
  `take.setExpression()` to return to the underlying speech pose. A new speech
  sample releases the previous mix. The bed animation owns its own expression
  channels. This rehearsal changes no mission dialogue or save behavior.
- For the private walk comparison open `?lang=vi&walk=compare&outfit=campus` on
  localhost. Select the supplied `alex.optimized.glb` in the file picker. The file
  stays on the device. The reader verifies its size and SHA-256 and reads only
  skeleton transforms and the `walk` channels. No source mesh, material, texture,
  root translation along the path or second animation is applied to Alex.
  The owner confirmed authorship of the walk for this internal comparison.
  The source GLB stays off-branch and is excluded from distribution.
- In the file-based comparison the left view uses the native gait. The right uses the
  fitted timing and angular signals with Alex's existing leg solver. Compare both at 1.25 m/s
  on the same 6.95 m path. Use the slider to inspect heel loading, the turn
  and the stop. Switch view or outfit at a fixed sample. The 240 poses cover
  eight seconds at 30 Hz. Live display speed depends on the device.
  Neither controller advances the authored bed take.
- For the self-contained [jeans and hands comparison](http://localhost:5174/dev/alex-bed/?lang=vi&walk=hands)
  press Play and switch between tracking, front, side and the two hand views.
  Both halves use Tee’s fitted walk on Alex. The left keeps Alex’s door pose
  at all 30 finger joints. The right eases the curl with the arm swing and
  straightens the outside fingers as the thigh passes. Pause at samples 96,
  111 and 149 for swing extremes and 126–129 for the turn. Scrub to 240 to
  check the return to rest. The opt-in Room 607 review uses the version on
  the right. The normal game build has no dependency on this rehearsal.
  The fit stores 34 relative samples from the owner-authorized walk only,
  expressed in Alex’s units. No source mesh, skin, material or other clip is
  included. The original file is only needed to reproduce the fit with
  `fitAlexCycle(await readWalk(bytes))` in the local file-based comparison.
- For matching portraits, use `?lang=vi&still&view=front` and switch to `angle` for 35°.
  Camera distance, field of view, lights and pose stay fixed. The other views are
  `side`, `face`, `light` and `street`. `capture` hides the controls
  while retaining the proxy label and timestamp. Reduced-motion users start paused.
- The 11.4 s take has 343 sample points at 30 Hz including both endpoints. The GLB contains
  one skin, 53 joints, nine skinned parts, two independently switchable garment meshes,
  a shared body and small outfit-specific coverage pieces. Two eyelid morph tracks animate
  the face and lashes. A generic GLB viewer displays Home. The controller restores Campus
  opacity on actor-local material copies without altering the shared asset.

| Time (seconds) | Performance |
| --- | --- |
| 0–0.53 | Stand, shift weight to the right and roll off the left toes |
| 0.53–2.65 | Build to walking speed, pass the slippers and step onto the rug |
| 2.65–4.10 | Lead with the gaze, step through a quarter turn and decelerate |
| 4.10–4.36 | Hold both feet and the pelvis still beside the bed |
| 4.36–5.51 | Lower the hips and brace the left palm |
| 5.51–8.17 | Pivot and clear the edge with one leg, then the other |
| 8.17–9.78 | Settle the back and head onto the pillow |
| 9.78–11.40 | Close the eyes and breathe |

## Contract for the host

The controller lives in
[`createAlexBedPresentation.ts`](../../src/features/chapter1/alex-bed/createAlexBedPresentation.ts).
The host supplies an independently loaded or skeleton-cloned actor and its clip. The actor's
parent is the room-local origin, with identity scale. Use the render loop's elapsed seconds.
The host controls the camera, input, scene lifetime and any decision to enter or leave the story.

All travel is already in `pelvis.position`. Keep the actor and `Root` stationary at the room
origin. Never attach this clip to the moving player or add its displacement a second time.
If the player has already walked to the bed, start at `"bedside"`. The full take matches
the 1.25 m/s walking speed in [Room v2](../../src/features/roomv2/game/engine.ts) during
the steady steps. It requires no change to that engine, player speed or collision.

```ts
const take = createAlexBedPresentation({
  actor, clip, outfit: "home", startAt: "bedside",
  onDone: finishPresentation,
  onSkip: skipPresentation,
});

// Host frame
take.update(deltaSeconds);

// Only on host skip
take.skip();

// On exit or cancellation
take.dispose();
```

Both terminal paths settle on the same final pose **before** invoking exactly one callback.
Re-entrant calls are ignored. Disposal is silent. It restores transforms, materials, clothing
visibility and culling on the borrowed actor. The host remains responsible for removing the
actor and releasing its own geometries and textures. Use `startAt: "door"` for the full take
or `"bedside"` for the last 7.3 s. The controller never saves, advances time, emits REST,
registers a skip binding, changes collision or manipulates the first-person player.
No actor is auto-loaded into New Game, and no video is used for runtime playback.

## Checks and limitations

Run the focused tests with

```sh
pnpm --filter @scammaze/game test src/features/chapter1/alex-bed
pnpm exec gltf-transform validate apps/game/src/features/chapter1/alex-bed/alex-607.glb
pnpm typecheck
pnpm build
```

The fixture test parses the GLB with Three.js and bypasses only image decoding. It checks
weights, shared skin, material cleanup, plant and lift, the evaluated skin at contact points,
joint continuity and callback re-entry. It also checks the lead of the head and shoulders,
alternating foot support and arm swing, speed, hip acceleration and the full stop. At 120 Hz,
the largest displacement of a planted heel or toe anchor was 0.41 mm over the approach and
edge sit. These are fixed foot-local reference points. The 30 Hz keys and Three.js interpolation
both contribute to this measurement. The interactive browser review also decodes the actual
textures. For production checks, confirm there is no `alex-rehearsal` or `dev/alex-bed`
reference in `apps/game/dist`.

The static duvet does not compress. A reference pass on the original bed animation used a
1 mm height grid from the apartment meshes and measured the following approximate vertical
offsets for Home. The new approach matches every original animation channel from frame 148
(4.93 s) onward. Negative values mean overlap with the visible fabric surface.

| Sample | Offset |
| --- | ---: |
| Hips at 5.50 s | −2 mm |
| Left palm at 5.50 s | −1 mm |
| Hips at 11.40 s | +2 mm |
| Heels at 11.40 s | about −1 mm each |
| Back of head at 11.40 s | +2 mm |

The largest local fabric overlap in that pass was about 18 mm in Home and 31 mm in Campus.
Small overlaps also remain around the collar, sleeve openings, inner trouser seam and hems.
The measurements show vertical contact. They cannot guarantee collision behavior between
samples. Final appearance approval, game triggers, save/REST transitions, a live street test
and physical Mac/device checks are outside this preview.
