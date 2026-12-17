# Saigon Centre verification

## Baseline

Measured on clean main `fbc99a94cdda1156252861261834654ec89c2810` before mall integration. Linux, Intel Xeon Platinum 8573C, Chromium 158.0.8127.0, SwiftShader, 800 × 450 at DPR 1. The native scripts/benchmark-saigon.mjs cold run on Vite development server reported a target crash after 39.914 seconds with 243 asset requests started, 215 completed and 53,469,195 bytes received. No valid steady FPS or GPU timings resulted. On a separate single-process diagnostic run, the first expansion frame occurred but the screenshot failed. Peak sampled Chromium RSS was about 3.06 GiB. Image source estimates are cumulative decoded pixels and must not be read as live GPU memory.

Measure production and development separately. Retain failed runs. Keep repeat count, browser flags and viewport fixed between matched runs. No hardware GPU has been measured.

## Layout and circulation checkpoint

Tested through the private editor's /map-editor.html entry in a clean Chromium profile. Located Saigon Centre by name, switched from 2D to 3D, clicked Export JSON, compared all 327,022 bytes with the supplied file, imported that file, saved locally and reloaded. Both searches found the protected site. SHA-256 and 858 operations matched. The first 3D capture showed only the selected roof. The revised camera includes the full tower. These two views document the editor geometry.

[2D parcel](evidence/editor-plan.png) · [3D overview](evidence/editor-overview.png)

The integration test assembles the native street, districts and boarding house before applying the owner delta. It found no intersecting generated buildings, native solids, old POIs, generated props, street furniture, shade trees, bins, vehicle centrelines, crosswalks or pedestrian waypoints in the surveyed area. Pavement was also sampled every 0.5 m. All 11 original Bus 06 edges remain. The tested traffic graph had 214 edges and the exterior pedestrian plan had 186 spawns. This check covers spatial data. Inspect rendered paint and async assets separately.

The targeted 72-test run included the map snapshot, traffic, pedestrians, image headers, radar, lift selector, 26 powered stair directions and the two car controllers. It exercised entry, movement through every floor height and an unavailable destination. Test failures during development exposed a skipped road section and a test that measured a chord instead of distance along the tread path. Both were corrected.

## Acceptance still open

- Inspect native props, painted roads, lamp posts, collision and physical site clearance after streamed assets finish loading.
- Real game entry through /saigon and Chapter 1, outdoor save and return, bus, phone, missions, minimap and city view.
- Every public floor and every vertical transition. Check the atrium at several eye heights, movement and doors, storefronts, collision, atmosphere and sound.
- Cold entry, approach, crossing a door, floor and store transitions, exit, revisit and resume. Report times, resident detail, memory and renderer counters.
- Compare dated views and temporal motion with the walkthroughs. Record remaining errors before further production passes.

## Cleared parcel in the full world

After the compatibility-tier source changes, production /saigon ran to the [Lê Lợi viewpoint](evidence/cleared-ground.jpg) at (406, −34), yaw −1.57, pitch 0.08, clear weather at 13h. The pink public paving survives. No old houses, lamps, asphalt, markings or trees are visible across the cleared foreground. The browser signalled the player at 15.7 seconds. The [second sample](evidence/cleared-ground.json) reported 317 draws, 412,345 triangles, 195 geometries, 132 textures and 542.2 ms per frame (1.84 FPS). This is a single engine reading on a software rasterizer, before rendering the podium. Total Chromium RSS peaked at 2,625,240 KiB in one-second samples. A failed resource request appeared early in the log. Investigate URLs in the next run. Startup times between dev and production cannot be compared directly.

## Production control at 16b4f31

Fresh single-process Chromium 158.0.8127.0 with ANGLE SwiftShader, Linux Xeon Platinum 8573C, DPR 1, 800 × 450, 64° vertical FOV. Loaded the Vite production preview at `/saigon?debug=1&hud=0&perf=1&perfTrace=1&perfHud=0&t=406,-34&ty=0.17&yaw=-1.57&pitch=0.08&hour=13&weather=clear`. The initial player became available at 18.30 s. Peak sampled Chromium RSS was 3,439,232 KiB. This control includes the map delta and the reduced source sizes. The earlier untouched main baseline remains above.

| Camera | X, Z in metres | Yaw, pitch in radians | Calls | Triangles | Game rolling FPS | Mean synchronized interval, ms |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| Street | 406, −34 | −1.57, 0.08 | 317 | 412,345 | 0.75 | 898.66 |
| Gate | 431.5, −30.5 | −1.05, 0.10 | 316 | 363,170 | 0.82 | 1,237.77 |
| Future lift lobby | 486.5, −21 | 1.57, 0.03 | 8,529 | 4,388,025 | 0.42 | 3,277.12 |

Cut to gate and lobby with the built-in debug position control. Each sample waited for the next frame and read one pixel to synchronize outstanding work. Readback includes queue stalls and CPU work. It cannot isolate GPU time. The game measures the recent rolling frame rate independently. Nine synchronized intervals at the street and six at each other position are diagnostic samples only. [Raw measurements](evidence/control-16b4f31.json).

The six-file verification run passed all 65 tests, covering map identity, city network, circulation, saves, streaming and mesh geometry. Seven ceiling meshes agree with clipped areas within 0.005 m². This is a geometric check, independent of rendered gameplay.

## First full-world gallery pass

Production /saigon, the software configuration above. Player ready at 18.20 s. Moved the camera to eight poses in one visit using the game's diagnostic controls. Captures include [the installation from L1](evidence/suspended-gallery.jpg) and [the up escalator looking east in local coordinates](evidence/ascending-l1.jpg). These are in-engine views before shop fit-out. Retain them to check whether later finishes, occlusion and lower tiers compromise sightlines. A console network error appeared at startup. No shader compile errors appeared in the capture log.

Open `/saigon?debug=1&hud=0&t=489.5,-22.2&ty=0.72&yaw=-1.55&pitch=0.24&hour=13&weather=clear` to approach the atrium escalator. In a separate 406 × 230 input run, the player started at (411, −34), walked across the apron, opened the Lê Lợi doors by proximity, climbed the approach and reached L1 at (439.10, 0.72, −32.45). No position setter was used after that starting URL. Keep this route separate from performance samples.

An automated envelope test found a 10 mm overhang at the lot edge. Recessed the perimeter return and checked all four extrema on the assembled meshes. Verified cold spawn, cancellation, one-floor rehydration on L3 and B2, restoration of the camera mask, retirement beyond 235 m and disposal on teardown.

## Street to L5 on the gallery build

A single production /saigon page started west of the site. Its only initial pose was in the URL. A Playwright harness sent synthetic browser mouse drags and game keys, including E, arrow keys and Enter. It read the game state after every command. The first route stopped against a real column at local (−34.50, 4.46). The revised path went around it. No position setter, floor override or simulated lift result was used in the route. The gallery build matches `ea743db` except for the final 11 mm inset of the paving edge. The measurements below use the rebuilt commit.

The [command and landing log](evidence/route-ea743db.json) covers 68 operations in a 406 × 230 browser, ending after 454.43 s wall time. It includes entering L1 from Lê Lợi, boarding lift A at L1, taking it to B2, disembarking and walking on six consecutive up escalators. The feet reached −9.08, −4.28, 0.72, 6.52, 11.72, 16.92 and 22.12 m in order, and the zone label changed to each destination. The player also walked along the moving steps. Repeat with stationary riders and again after the shop fixtures are present. The small route window is for movement verification only. It peaked at 3,959,204 KiB in one-second RSS samples.

### Matched camera control

Compared with `16b4f31`, same 800 × 450 DPR 1 viewport, software browser, poses, sample counts, clear weather and 13h. Feet at the lift lobby now rest at the L1 datum of 0.72 m instead of the cleared pavement at 0.16 m. The two exterior eye heights match. This single run includes the envelope and mechanics before shop fit-out. Failed runs were stopped on low system memory before all three measurements and excluded. No external hardware GPU was available.

| View | Draws | Triangles | Engine rolling FPS | Synchronized mean, ms | Geometries | Textures |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Street](evidence/le-loi-ea743db.jpg) | 362 | 570,358 | 0.61 | 1,279.48 | 280 | 132 |
| [Gate](evidence/door-ea743db.jpg) | 361 | 529,389 | 0.61 | 1,997.07 | 296 | 133 |
| Lift A | 35 | 202,773 | 0.82 | 580.55 | 304 | 134 |

The [browser report](evidence/gallery-ea743db.json) identifies ANGLE SwiftShader. Player ready at 20.85 s. Peak sampled Chromium RSS of 2,250,208 KiB only describes this visit. The shell build accumulated 306.1 ms with a maximum observed task of 39.4 ms. Task timings include JS wall time and scheduling effects. The exterior became slower at both cameras. The interior submitted fewer unrelated districts and improved, but the entire software run remains slow. Raw draw counts, geometry counts, texture counts, frame time and frame rate answer different questions. The failed startup request was the Google Fonts stylesheet.

Run `pnpm build:game`, serve the build with `pnpm --filter @scammaze/game exec vite preview --host 127.0.0.1 --port 4173`, and run `node apps/game/scripts/qa-saigon-centre.mjs --software --out=/tmp/gallery-run-1`. Set CHROME_PATH and PLAYWRIGHT_MODULE to the browser and Playwright entry used for the control. Use a new output directory for each run. Omit --software for the browser default and verify the reported renderer. The --control flag selects the older lift-lobby height. Alternative modes --mode=route and --mode=ride check continuous travel and passive ascent. The benchmark mode uses position cuts. The route mode uses the current layout's waypoints.

## Powered travel and tenant plans

The separate `--mode=ride --width=480 --height=270 --software` run used the production /saigon build at the atrium. The player stepped on, released movement input and rose from L1 to L2. Across 454 observed frames, 22.46 s of game time produced 13.70 m along the incline and combs, matching 0.61 m per game second. Local Z stayed at 10.73 m to the sampled millimetre. Time and distance are both referenced to the last position and phase of the preceding input command, including one moving tick before the next call. The [samples](evidence/passive-ride.json) include wall time since the observation command. Wall time is considerably longer than simulation time on this machine. The [arrival](evidence/passive-ride.jpg) is after the player stepped away and turned back. Check handrail registration and repeated ride cycles separately.

The floor plan suite has 80 passing tests across eight files. The new tests intersect actual polygons to check slab voids, approach and landing strips, the perimeter and neighbouring units. A second test flood-fills static avatar constraints from the public lift at 400 mm intervals with a 280 mm horizontal clearance. It covers approaches to both lift banks, public stair lanes, exterior doors, counters, islands, store openings and the inner half of full-depth rooms. It found narrow access at L4 tea and L5 dining, both corrected. Items are checked against their corresponding unit. Repeat in the occupied game before accepting the spaces.

## Retail pass

All 81 Saigon Centre tests passed across nine files. The game TypeScript build and Vite production bundle passed. The new geometry test opens every occupied sector, validates bounding spheres, indices, normals and layer masks, then evicts each floor. Each floor returns the shared mesh count to zero. The test uses a deterministic work queue and mocked 2D drawing context. It cannot establish image quality.

Two rounds of /saigon captures exposed a blank return behind the L3 sports shops and identical cosmetics advertisements. Added display windows, lit mirrors, cosmetics testers and different artwork. These are direct game canvas captures from diagnostic camera cuts, clear weather at 13h, vertical FOV 64°, SwiftShader. Coordinates are local (x, feet y, z), yaw and pitch in radians.

| View | Local pose | Angles | Render buffer |
| --- | --- | --- | --- |
| [L1 beauty](evidence/beauty-fit.jpg) | (−10.75, 0.72, 4.62) | 0.63, −0.139 | 856 × 482 |
| [L1 south window](evidence/return-fit.jpg) | (−7.90, 0.72, 16.80) | 3.14, 0.04 | 856 × 482 |

The [L3 diagnostic sample](evidence/retail-geometry.json) includes a 131.6 ms peak assembly slice and 41.5 ms maximum retail job. These are JS wall times during a multi-floor pose change. No hardware timing is inferred. Reduce synchronous floor work and improve distant mannequin detail, rear contrast, public seating, light bounce and human activity. Earlier traversal results precede the live fitting collisions.

## Lê Lợi to the L1 displays

The production game starts on the public sidewalk at world (411, −34), looking towards the Lê Lợi entrance. Only the initial pose comes from the URL. A single page follows the approach, the automatic doors, the main hall, the ÉTÉ beauty island and the GENT window. The driver uses keyboard and mouse-drag events. It reads feet, door travel and the game clock without setting the player position or the active floor.

### Reproduce the two runs

Run `pnpm build`, then `pnpm --filter @scammaze/game exec vite preview --host 127.0.0.1 --port 4242 --strictPort`. In another terminal, with Playwright and Chromium available, use fresh output directories. Set `PLAYWRIGHT_MODULE` and `CHROME_PATH` if the package or browser is installed separately.

```sh
export BASE=http://127.0.0.1:4242
node apps/game/scripts/qa-saigon-centre.mjs --mode=l1 --software --film --width=1600 --height=900 --out=/tmp/l1-walk
node apps/game/scripts/qa-saigon-centre.mjs --mode=l1 --software --probe --width=416 --height=234 --out=/tmp/l1-contacts
```

The film takes one JPEG per animation tick and three lossless PNGs from the same drawing buffer. The driver sets DPR to 1 and checks the native size on every tick. A missing frame, unexplained change in position or incomplete door cycle fails the run. Match the zero-based indices in `l1-walk.jsonl` to the six-digit filenames in `frames/`. The renderer's internal frame counter can advance more than once in a tick because of off-screen passes.

The contact run deliberately presses forward into each display. It checks the distance between the player centre and the authored collision face over the last six samples, then backs away from the cosmetics island. It cannot run with `--film`. No frames from it belong in the walkthrough.

### Continuous walk, 14 December 2026

Game revision `e52eed04f0790d9f79023d6f6da50d36b311ebd4`. The final production bundle matched the recorded build byte for byte. One production page in Chromium 158.0.8127.0 with ANGLE SwiftShader produced 594 consecutive 1600 × 900 frames. All 594 decoded in the H.264 export. Every game tick advanced 0.05 s. The 29.70 s silent video plays those ticks at 20 fps without cuts, inserted frames or interpolation. Capture took 2,440.47 s of wall time including startup. **This is not a real-time performance result.** The [route record](evidence/l1-route.json) contains the source tree, controls, poses, trace digests, door travel and checksums of the separately delivered PNGs and MP4.

| Event | Tick | Game time (s) | Local feet (x, y, z) in metres |
| --- | ---: | ---: | --- |
| Lê Lợi facade PNG | 46 | 2.35 | (−87.987, 0.16, −1.330) |
| Both leaves start sliding | 84 | 4.25 | (−77.399, 0.16, −1.318) |
| Both leaves at 2.20 m | 98 | 4.95 | (−74.495, 0.714, −0.873) |
| Clear of the threshold on L1 | 116 | 5.85 | (−70.921, 0.72, 0.358) |
| Both leaves closed behind the player | 139 | 7.00 | (−66.752, 0.72, 2.764) |
| ÉTÉ PNG | 349 | 17.50 | (−11.699, 0.72, 4.085) |
| GENT PNG | 580 | 29.05 | (−7.138, 0.72, 27.320) |

The maximum measured horizontal step was 0.44001 m and the largest vertical step was 0.07228 m. The player stayed on the 0.72 m floor after clearing the entrance. The sustained sideslip past ÉTÉ uses D. The subsequent turn shows the escalators and all six GENT bays before the close view of the centre four.

Reviewed the three native stills and the decoded walk. The watch and bag displays now flank the glazed entrance. The lobby coves and reflected shop lights remain legible against the stone. The testers rest on the counter, and the four close mannequins have distinct outfits, poses and planted shoes. The distant cosmetics displays still repeat some stock. Details in CÙ LAO appear on approach, and the upper gallery repeats the SÁNG sign. Compared with the [A01 and A02 reference samples](REFERENCES.md), the approach and hall are still conspicuously empty of people. The storefronts are interpretations, not surveyed replicas.

Both runs reported a failed Google Fonts stylesheet request, with no shader or page exceptions. Hardware frame rates, phone controls, night and rain, Chapter 1 entry and the other floors were not rechecked in this pass.

### Live contacts, 14 December 2026

The 416 × 234 pass took 671 game ticks (33.1552 s of game time). The two door leaves cleared 2.12 m of travel at tick 100. The player cleared the entrance on L1 at tick 120. Both leaves returned to within 5 mm of the closed position at tick 143.

| Display | Face Z (m) | Last six ticks holding W | Player Z (m) | Centre-to-face gap (m) |
| --- | ---: | ---: | ---: | ---: |
| ÉTÉ counter | 2.84 | 340–345 | 3.14574 | 0.30574 |
| GENT glazing | 30.14 | 665–670 | 29.86492 | 0.27508 |

Neither face was crossed. Holding S for five ticks after the first stop moved the player back to Z 4.19573. These checks cover the two sampled approaches, not every edge of either shop.

### Regression checks

`pnpm build` and `pnpm typecheck` passed. The targeted Vitest run passed 96 tests in 12 files: the ten Saigon Centre suites plus `saigonApprovedMap.test.ts` and `saigonRenderBudget.test.ts`. The site test reconstructed all 858 edits in order and matched the original JSON SHA-256 recorded in [HANDOFF.md](HANDOFF.md). The fitting checks cover both feet on the window plinths, six GENT silhouettes inside their recesses, the supported ÉTÉ tester sets, luggage clearances, the Lê Lợi approach and light-field disposal. These checks are independent of the visual review.

```sh
pnpm --filter @scammaze/game exec vitest run src/features/citymap/saigonCentre/ src/features/citymap/saigonApprovedMap.test.ts src/features/citymap/saigonRenderBudget.test.ts --maxWorkers=1 --testTimeout=120000
```

## B2 bakery and dining walk

The B2 pass was built on `b99340b7fa37d6d56e8ddc7f55f1d55f9803ec0a`. Only the B2 food counters, kitchens, tables and booths opt into the new display cases, serving trays, kitchen equipment, chairs and place settings. The owner map, commercial footprints, collision data, L1 displays and L4 assemblies remain on their existing paths. Products and menus are fictional. The B2 handoff supplied the starting models. Shared decoration and washroom changes were excluded.

- `pnpm build` and `pnpm typecheck` passed. The 11-file Saigon Centre suite passed all 90 tests including the existing L1 display tests. The approved map and render budget suites passed another eight tests. The B2 test checks 101 samples on each of six segments at 310 mm clearance. It verifies that fixture centres at BƠ, LA MIE and BẾN are occupied and the new kit selects no fixtures on the six other floors.
- The [continuous capture record](evidence/b2-trace.json) covers one production /saigon page at 864 × 486, 13h and clear weather. Starting outside lift A on B2, the driver used keyboard events and mouse drags to reach the BƠ counter and the seating aisle inside LA MIE. The only initial position was in the URL. No floor changes, collision overrides or pose cuts were used. This visit does not test riding the lift, sitting, or service interactions.
- 356 ordered samples across 17.8 simulated seconds covered 34.02 m. Feet remained at −9.08 m. The maximum displacement between consecutive samples was 0.210 m. The renderer counter advanced by more than one on some ticks (14 additional render IDs total). The trace measures the motion clock independently of render IDs.
- Chromium 158.0.8127.0 used ANGLE SwiftShader. The first and last samples were 282.59 s apart in wall time. The largest wall interval was 10.56 s during capture. The silent H.264 file presents the frames in sequence at 20 fps on the simulation clock and labels the software renderer below the image. This is not a hardware frame-rate benchmark. The Google Fonts stylesheet request failed. The clip SHA-256 is `d4a82cc4eeacbd3767fc1aa3aafd02d27538f501074a8e65008be847528e827f`.

| Stop | Sample | Simulated seconds | Local x, z in metres |
| --- | ---: | ---: | --- |
| Lift A | 5 | 0.3 | -26.850, 11.850 |
| BƠ pastry case | 231 | 11.6 | -15.342, -2.680 |
| LA MIE seating | 345 | 17.3 | -13.338, 4.727 |

Reproduce after building and starting the Vite game preview on port 4173. Set CHROME_PATH and PLAYWRIGHT_MODULE as in the gallery test, then run `node apps/game/scripts/qa-saigon-centre.mjs --mode=b2 --software --film --width=864 --height=486 --out=/tmp/sc-b2-new`. The harness writes the original JPEG sequence, three PNG samples from the same walk, JSONL input and pose trace, and browser report. At close range the pastry types repeat along the shelves. The game still needs visitors, local sound and lighting refinement for visual acceptance.

## B2 service and seating

### Continuous input check

The production build of `e059a92eeacf8eb0c59270cd4b7ae39a2a96c2ca` ran in Chromium 158.0.8127.0 at 864 × 486 on a Xeon Platinum 8573C with ANGLE Vulkan SwiftShader. The [trace summary](evidence/b2-service.json) records the checksums of the original JSONL input log and PNGs. The automated visitor started outside lift A by URL on B2 at 13h in clear weather. All subsequent travel used keyboard events and mouse drags. The four captures show the lift, queue with a server and passing visitor, pastry counter, and two guests facing one another across a LA MIE table.

- 401 samples over 34.028 m. Maximum planar step 0.21001 m. All samples stayed at B2, y = −9.08 m. All nine actors had loaded by sample 37. They are distributed between rooms, so the count does not imply that all nine were visible together.
- Game clock 19.318 s, wall span 362.247 s. The harness observed 1.104 samples per wall second, with 14 skipped renderer IDs. Median gap 606.6 ms, p95 1,863 ms and worst gap 35,231.4 ms. PNG readback and concurrent test activity affected this trace. The software run is far below real-time playback. Google Fonts returned an empty response.
- Compared with the prior bakery walk, the lift sample matched exactly at 57 calls and 218,979 triangles. At LA MIE the camera moved 2.72 cm from the previous sample and retained its orientation. The new seated pair took the view from 94 calls and 290,969 triangles to 114 calls and 364,206 triangles. The two input runs use different capture schedules, so wall times cannot isolate the cost of the cast.
- New and retained checks cover B2-only activation, chair headings, 5 cm sampling of pedestrian clearance, service and queue clearances, temporary occupancy versus save validation, room disposal, opaque returns and edge sight lines. Save/Continue was not exercised interactively in this pass.

Reproduce in a clean preview from the repository root with CHROME_PATH and PLAYWRIGHT_MODULE set as above. Use an empty output directory per run.

```sh
pnpm build
pnpm --filter @scammaze/game exec vite preview --host 127.0.0.1 --port 4173
# In a second shell
node apps/game/scripts/qa-saigon-centre.mjs --mode=b2 --software --width=864 --height=486 --out=/tmp/sc-service
node apps/game/scripts/qa-saigon-centre.mjs --mode=b2profile --software --width=864 --height=486 --out=/tmp/sc-profile
```

### Opaque wall check

The follow-up uses the full-height opaque returns from the retail floor plan. It checks the width of the guest against both ends of a partition to retain partially visible silhouettes. The pedestrian continues moving and the glass shopfronts stay transparent. The fixed-pose diagnostic uses the same script against two production previews and cuts directly to each pose. It is separate from the input walk above. Each sample waits for a one-pixel GPU readback. Five intervals per view only support a short diagnostic on this software renderer.

Each cell follows the same order. First comes the animated cast (e059a92), then wall culling (625be9e), then the illuminated LA MIE return (8acfc6f). The camera, field of view, browser, renderer and loaded cast of nine matched across all three builds.

| Pose | Calls | Triangles | Mean synchronized interval, ms |
| --- | --- | --- | --- |
| turn | 156 / 134 / 134 | 664957 / 546718 / 550082 | 634.8 / 652.2 / 613.2 |
| aisle | 126 / 104 / 104 | 556753 / 438514 / 441878 | 720.4 / 634.2 / 1205.2 |
| queue | 83 / 83 / 83 | 383123 / 383123 / 386479 | 1161.3 / 704.4 / 731.8 |
| seats | 114 / 114 / 114 | 364206 / 364206 / 367570 | 979.2 / 877.7 / 707.1 |

The wall test alone removed 22 draws and 118,239 triangles at both lift-side views. The queue and seated pair retained the same geometry counts. The turn interval rose from 634.8 to 652.2 ms despite the smaller workload. After adding the sign the aisle mean rose from 634.2 ms to 1,205.2 ms in this sample. The extra 3,364 triangles were batched with the room and added zero draws at that pose. The cause of the timing change remains unverified. Timing varies substantially across runs. These results provide no hardware FPS guarantee. The original wall shown in the first two builds was blank. The final return adds a fictional bakery sign, wheat reliefs and picture lights while retaining the opaque partition. The final two revisions were checked at fixed poses. Only the initial cast revision has the full input walk here.

The final suite passed 102 tests in 14 files. Run `pnpm --filter @scammaze/game exec vitest run src/features/citymap/saigonCentre src/features/citymap/saigonApprovedMap.test.ts src/features/citymap/saigonRenderBudget.test.ts --maxWorkers=1 --testTimeout=120000`. Each production build includes TypeScript compilation.

## Gallery input and menu restoration

Use a production build and a fresh output directory per run. The optional `--software` flag selects software rendering. Provide `CHROME_PATH` for a local Chromium executable if Playwright does not already have one. Run these from the repository root.

```sh
pnpm build
pnpm --filter @scammaze/game exec vite preview --host 127.0.0.1 --port 4173 --strictPort
# Second terminal
export BASE=http://127.0.0.1:4173
export PLAYWRIGHT_MODULE="$(node -p 'require.resolve("playwright")')"
node apps/game/scripts/qa-saigon-centre.mjs --mode=gallery --software --width=416 --height=234 --out=/tmp/sc-gallery
node apps/game/scripts/qa-saigon-centre.mjs --mode=resume --software --width=832 --height=468 --out=/tmp/sc-resume
node apps/game/scripts/qa-saigon-centre.mjs --mode=galleryprofile --software --width=704 --height=396 --out=/tmp/sc-profile
```

The gallery entry is `/saigon?debug=1&hud=0&perf=1&perfTrace=1&perfHud=0&t=506.3,-27.96&ty=-4.28&yaw=.11&pitch=-.056&hour=13&weather=clear`. Keyboard events come from the browser. The look controller dispatches drag events to the game canvas and window. The driver reads pose after each frame. The lift control is the game's own HTML menu. A gallery run writes `walk.jsonl`, named stills, the selector screenshot and `report.json`. The separate fixed-pose profiler uses debug position/time/weather setters and synchronous pixel reads.

### Continue from the main menu

The standalone city route has no Chapter 1 save menu. The `resume` run opens `/` with a V3 test fixture in an empty Chromium context. It seeds one outdoor placement from a prior walk at MÚI (489.95829, 6.52, −27.96018). It chooses Continue, walks with W, uses Escape and Return to Main Menu, reads the saved game, reloads, continues and then returns to the menu again.

In the run on `40a6794`, the player moved 1.26 m. The two game saves contained (489.8357783843939, 6.52, −29.214209865689654), yaw 0.0973853 and pitch −0.0896. Position drift was 0 m. Both scene captures showed the MÚI aisle and the central clock at that pose. Remote font requests failed and the menu soundtrack request aborted when leaving the menu. No JavaScript or shader error was reported. This verifies the UI cycle with the fixture on a stable floor. It leaves naturally progressed story saves, moving stairs and lift occupancy untested.

### Verified gallery walk

On the production assets at `98209d8`, one `--mode=gallery` run on Chromium 158.0.8127.0 and SwiftShader at 416 × 234 reached all 18 named views. [The route](evidence/gallery-route.json) has 1,671 samples across 114.41 m of three-dimensional movement, 76.244 seconds of simulation and 618.341 seconds of elapsed walk time. The route uses one initial spawn. It crosses ANN, MÀU and MẮT, calls lift A from B1, boards, selects L1, leaves and takes the moving steps to L2. With movement keys released for 2.65 simulation seconds the measured velocity along the incline was 0.610 m/s. The player finished near SEN, after the DÁNG, skincare and MÚI views, at local (−23.996, 6.52, 4.925). The font request failed. The driver recorded no game or WebGL errors.

A repeat of `--mode=resume` at this revision exhausted the driver’s fixed Enter sequence during the cinematic voice hold. The screen still showed “Click to continue”. A RAM guard stopped a second attempt during a concurrent build. The successful save cycle above refers to `40a6794`. Recheck after waiting for the actual Continue prompt.

### Matched gallery cost

The [seven-view comparison](evidence/gallery-profile.json) uses production builds of `32a57f8` and `98209d8`, Chromium 158.0.8127.0, ANGLE SwiftShader on Linux with a Xeon Platinum 8573C, 704 × 396, vertical FOV 64°, hour 13 and clear weather. Each view has eight synchronous pixel-read intervals, a distinct engine timing sample and a position in world space. The arithmetic means below are across the same seven poses in one run per build.

| Metric | 32a57f8 | 98209d8 |
| --- | ---: | ---: |
| Calls per rendered frame | 87.14 | 92.43 |
| Triangles | 364,375 | 356,213 |
| Read interval (ms) | 753.06 | 742.41 |
| Engine frame (ms) | 837.19 | 947.74 |
| Engine FPS | 1.23 | 1.09 |
| Chromium peak sampled RSS (MiB) | 2,439.48 | 2,550.74 |
| Ready time (ms) | 15,845 | 15,965 |
| Peak retail job (ms) | 51.9 | 61.4 |

The cost of the new detail rose by 111.26 MiB in process RSS, sampled once per second, and the average engine frame took 110.55 ms longer despite fewer triangles. JS heap readings are sensitive to garbage collection. Draw counts and synchronous reads do not measure GPU time. Separate GPU timings, upload stalls and hardware FPS remain open. No software performance target is claimed.

### First L4 garden checkpoint

The five suites covering garden, structure, access, programme and mount passed 36 tests. The garden test walks both ways along the lift, tea corner, bookshop, glass door and seating court at ≤82 mm intervals using the motion hooks. Another test checks that the closed door prevents a long step, the leaves open and close from either side, checkpoints avoid the moving threshold and the floor above or below cannot trigger it. Geometry checks found 695 plant instances in the bed. Garden detail stores 14,164 triangles in seven batches, representing 81,768 triangles if every batch is in view. It drops all plant kits on release. The [L4 drawing](plans/L4.svg) was regenerated and verified separately.

The game TypeScript build and Vite production build passed. Diagnostic shots in Chromium 158 SwiftShader showed an unsupported band above the old terrace. L4's spandrel now follows L5's shorter edge. The indoor camera at world (479.49, 16.92, −25.32), yaw 1.088, pitch −0.03, FOV 64°, clear at 13:00 previously drew 8,510 calls / 4,694,431 triangles behind the tea-room wall. Masking enclosed space yielded 89 calls / 386,469 triangles. Those initial captures were 768 × 432 and 640 × 360 respectively. They check visibility and do not constitute a paired timing benchmark. A RAM guard closed that browser while the city was becoming visible. The open terrace, matched profiling and player travel require follow-up.

### Played-save return at MÚI

The [second menu check](evidence/gallery-resume.json) used production assets from `98209d8` and the revised `--mode=resume` driver above. The fixture has the chapter start action emitted by a played save. The driver also waits for the actual cinematic prompt if the intro appears. Run from the main menu at `/` in an isolated browser.

W moved the player 1.05 m. After Escape, Return to Main Menu, page reload and Continue the watch display was in the same place in the scene. The second return wrote a fresh timestamp. The two saved positions were both (489.8561969869949, 6.52, −29.00520488807471) with yaw 0.0973853 and pitch −0.0896 radians, for a measured drift of 0 m. Both saves retained `START_CHAPTER`. The external font request failed and menu soundtrack requests were aborted during transitions. The check covers placement through a real menu save cycle. A save containing later mission progress and hardware timing are still outstanding.

### First west shop fit

`pnpm build` passed, including the Chapter 1 lab exclusion check. From the repo root run `pnpm --filter @scammaze/game exec vitest run src/features/citymap/saigonCentre src/features/citymap/saigonApprovedMap.test.ts src/features/citymap/saigonRenderBudget.test.ts --maxWorkers=1 --testTimeout=120000`. All 118 checks in 16 files passed. The gallery test covers independent release of book and clothing prints. The garden tests include the rear aisle beside the long table and the front of the service bar.

In the diagnostics below Chromium 158 ran SwiftShader at clear 13:00 on the normal `/saigon` route. Fixed camera placement and readback are diagnostic only. The 832 × 468 counter view at (470.04, 16.92, −30.39), yaw 3.042, pitch −0.047, showed four tea card designs, urns and trays. At (465.05, 16.92, −32.959), yaw −0.47, pitch −0.08, the two pendants are above the long table. The return counter repeated the brewing room too closely. TRANG's entrance at (461.68, 16.92, −29.59), yaw 1.57, pitch 0.007, showed the two window displays, a clear central aisle and stocked racks back to the register. At that position 8,550 draw calls and 4,795,891 triangles included city meshes behind the shop walls.

The separate 640 × 360 exterior run saw 8,362 calls and 4,114,373 triangles at the garden threshold, 8,445 and 4,556,944 on the walk, 7,582 and 3,805,317 across the court, 361 and 651,220 facing the tower and 2,319 and 2,578,173 on the outer path. Of 8,230 mesh records in the threshold view, 5,795 used standard materials from the core neighbourhood about 800 m away. The sky proxy creates rectangular streaks on dry wood and the court needs planted shade. These are open review items.

## Terrace recovery and walk

The clean recovery initially passed 119 of 120 checks. The single failure identified three stale footprints in the L4 drawing. Regenerating from the fitted plan changed only L4. Two booth outlines and a host station replaced the obsolete return-counter outlines. The later planting pass also added three root locations and updated one crown symbol. The geometric suite checks all seven plans. The map export test matched SHA-256 `f194fc42359f285edf5550a836ffe88da3ce7345a05be88499f23543fdea3690` against the 858-operation input.

The production game tree for the first capture is `da6005955f6afa75cf46f9f4ba15e862d3716ce5` (the `apps/game` subtree). The root typecheck and build passed, including the built lab exclusion check. The game assets and index matched the isolated Vite build used for capture. All 121 tests in the 17 files below passed. They cover both directions across the threshold, sliding and fixed glass, stand and restore clearance, the diagonal tea corner, contacts with the seats, retained skyline objects, layer restoration and the ceiling on planted detail. The final garden geometry has 698 plant instances and seven batches, storing 14,598 triangles and submitting up to 93,544 when all batches are in view.

Use a fresh destination per run. From the repository root, start the game preview and set `BASE`, `CHROME_PATH` and `PLAYWRIGHT_MODULE` as in [the gallery setup](#gallery-input-and-menu-restoration). The short walk uses the same keyboard and mouse-look driver as the longer one. It sets a single initial URL position and captures the native drawing buffer at pixel ratio 1. The profile moves the camera with debug setters. Only the walks test travel.

```sh
pnpm typecheck
pnpm build
pnpm --filter @scammaze/game exec vitest run src/features/citymap/saigonCentre/ src/features/citymap/saigonApprovedMap.test.ts src/features/citymap/saigonRenderBudget.test.ts --maxWorkers=1 --testTimeout=120000
# Run these with the preview running
node apps/game/scripts/qa-saigon-centre.mjs --mode=terrace --software --width=1600 --height=900 --film --out=/tmp/sc-terrace
node apps/game/scripts/qa-saigon-centre.mjs --mode=garden --software --width=416 --height=234 --out=/tmp/sc-garden
node apps/game/scripts/qa-saigon-centre.mjs --mode=gardenprofile --software --width=832 --height=468 --out=/tmp/sc-terrace-profile
node apps/game/scripts/qa-saigon-centre.mjs --mode=l1 --software --width=416 --height=234 --probe --out=/tmp/sc-street
```

The recovered dry court showed large rectangular highlights across the wood. A fixed-camera comparison at 13:00 in clear weather showed the scattered horizon on the replacement boards, with the change to the tree mix concentrated in the existing beds. The first implementation reduced the ten-pose mean from 697 to 484 draws. This was a development comparison with concurrent work on the machine. The subsequent office occlusion test and denser flowering crowns changed the final workload. Neither run establishes a hardware frame rate.

### Tea lounge sightline

The first native terrace take from `2cd6767` exposed two booth posts across the letters above the long table. A ray cast from 1.30 m in front of the print hit the wood at 1.171 m. The posts now terminate under one fascia with a recessed light strip. The test in `gallery.test.ts` samples 19 positions across the lettering at three heights and requires an unobstructed hit on the printed face. The outdoor route, tea fixtures, player blockers and floor drawing are unchanged. The later take stops slightly sooner on the way to TRANG so that the whole shop sign fits the 64° vertical field of view.

An early 416 × 234 `garden` run ended when the Chromium target closed after sample 810 during a concurrent build and capture. The player had used the floor selector, walked from L2 to the L4 tea shop and stopped against its counter at local z = 6.161 m. This incomplete run does not cover the door or garden. A complete walk must start again from L2. Keep the browser runs separate when profiling memory.

### L2–L4 terrace round trip on `217112d`

One input-driven Chromium 158/SwiftShader session at 320 × 180 began in the L2 lift lobby, used the floor selector to L4 (16.92 m), walked past Trà Mộc and TRANG, crossed the garden door, reached the far tower view and walked back through the same door into the interior. The 2,139 consecutive trace samples cover 172.43 m of horizontal travel and 103.64 engine seconds. The route used real keyboard/mouse input after one initial URL start. Tower and back-inside checks occurred at samples 1,752 and 2,136. The slider leaves shifted fully (+1.28/−1.28 m) at both crossings, then closed after moving clear (out 1,255 → 1,347; return 2,067 → 2,107). The avatar was blocked at the tea bar, fixed glass and bench at local z = 6.185 m, 9.243 m and 13.163 m, respectively. The Google Fonts request failed. Hardware performance remains unmeasured. The previous native clip covers only the outbound portion, and this run did not capture new video.

The [checked trace summary](evidence/terrace-roundtrip.json) contains the pose sequence at landmarks, controls, collision contacts, crossing indices and SHA-256 values of the original handoff. Reproduce under the same production preview with `node apps/game/scripts/qa-saigon-centre.mjs --mode=garden --software --width=320 --height=180 --out=/tmp/sc-l4-return`. The script compares the actual glass meshes with the player's movement. The short `terrace` route covers the outward leg only.

## L3 sports threshold

The production preview of local `fb23cc7` ran in Chromium 158.0.8127.0 with SwiftShader on a shared Intel Xeon Platinum 8573C host. The [input trace summary](evidence/l3-track.json) covers 271 samples over 21.39353 m. The player approached the glazing, walked through the door to the rear stock wall and reversed through the same opening. Feet remained at 11.72 m. The greatest horizontal step was 0.21001 m and the largest engine interval was 0.05 s. This took 12.8911 engine seconds, with 279.396 s of wall time to the final sample including capture stalls. The external Google Fonts stylesheet failed to load. No game exception was reported.

The [front-on podium view](evidence/l3-training.jpg) is a separate 832 × 468 fixed camera diagnostic. The local feet position was (−46.8475, 11.72, 2.15), yaw 0.003 and pitch −0.157 radians, vertical field 64°, clear at 13:00. That frame submitted 94 draws and 390,194 triangles. The second photo in the [opening article](REFERENCES.md#l3-sports-and-training) gives the composition. The side outfits are still similar and the folded shirts read poorly. No hardware FPS, full-floor acceptance or final match is claimed.

```sh
pnpm --filter @scammaze/game build
pnpm --filter @scammaze/game exec vite preview --host 127.0.0.1 --port 4173
# In another shell with Playwright and Chromium available
node apps/game/scripts/qa-saigon-centre.mjs --mode=track --software --width=320 --height=180 --out=/tmp/sc-track3
```

The 129 checks across 18 files and full workspace build were run on the preceding podium pass. The later contact shadows and camera changes were checked with 18 focused tests, a game production bundle, six in-route stills and independent fixed poses. Earlier memory-limited attempts were excluded. The optional family route beyond SÓNG has not been completed in this pass.

## L5 restaurant fit-out — 14 December 2026

**Checked at the dining checkpoint.** Started from the PR tree at `8fd0ef8`. Compared the imported L5 changes with the full tree of `708130e` before editing. The released plan is [L5.svg](plans/L5.svg), generated from the running fit-out by the single L5 drawing case. Its SHA-256 is `e910d813b0a4172822665fac2bab5fd775971119f21ca08ca2f17a56ca699d0d`. Checked the rendered plan against the two escalator pairs, the curved TSUKI entrance, the four islands and the back counters.

- Sampled 503.974 m of independent lines at 10,182 points through `createCentreMotion(furnishingAt).canStand`, with radii of 0.369 to 0.405 m. No rejected points. These include the customer approach, staff side of each island, cross aisles, and both returns at the deep service counters. These samples are a static clearance check. They are separate from the travel distance in a recording.
- Measured generated geometry for three servings each of sushi, noodles, grilled food and hot pot, turned by 0.079 radians. The first pot envelope extended 0.9 mm into its neighbour’s half of the handover tray. Shortened the two handles. Measured half-width is now at most 0.227 m in 0.244 m, all dish undersides touch the worktop, and the angled chair back stays within 0.984 m of its table centre. Added coverage in `dining.test.ts` and the imported `sushi.test.ts` for the combined regression run.
- Reviewed nine fixed views from `/saigon` at 832 × 468 with Chromium and SwiftShader. Use `--mode=diningprofile` for those poses. Changed the row of identical bowls, separated the second prep station and added landscape panels. Inspected the result at LỬA, LẨU and the L5 atrium in another diagnostic pass at 800 × 450. Clear, drizzle and monsoon presets were set directly for these observations. The Google Fonts stylesheet failed in this environment, with fallback fonts in use. Both passes returned complete reports and no JavaScript or shader errors.
- These are in-development diagnostics. Timing and call counts on the software renderer do not describe player hardware. A single continuous input run, lift and resume checks, build and combined tests are tracked separately. Remaining visual findings include hard squares in the wet entrance reflection, sparse lower gallery returns, an unlabelled information desk on the lift side and repeating colour runs on L4.

## Gallery and transfer review · December 14

Inspected eleven additional fixed diagnostic views at 832 × 468 at the checkpoint after `287d6b7`. These are distinct development views, separate from the production playthrough. The seven levels include the lit information sign, wet Lê Lợi threshold, ĐÁ and NÂU counters, B1 campaign wall, L2 footwear, L3 optics, lift index, stair nose, L4 department return and L5 skylight. The renderer completed all views. The same external Google Fonts stylesheet was unavailable. No uncaught errors or shader failures.

The central rail hid part of the escalator label. Raised it onto a post in the divider. The two front-facing NẾP dresses also matched across the passage. Changed the palette on the opposite side. Rebuilt all 14 trusses and 54 department rails in memory, verified the 28 destination labels, widths and mounting heights and examined the resulting palette selection. Their final appearance is left for the moving camera check. A clearance probe of the proposed floor segments prompted detours around columns or fixtures on B1, L3 and L5. This excludes moving doors, belt travel and visitors.

## Direct runtime verification · 14–15 December 2026

The published input checkpoint was `0c90775600522733c59edacc72585db2acbb975d`. The tested source tree (excluding this evidence and documentation) is `abd17591d7d70d911fc1add66e95097b4315b406`. It includes the recovered NPC/seat/route changes and removal of two unused imports that previously blocked the production build. Production build including the Chapter 1 output gate passed; the Saigon Centre Vitest batch passed 130 tests in 19 files. This was not a whole-game test.

### Lê Lợi to all seven levels, including the L5 entrance
- One initial street start in the production game, then trusted browser keyboard events and runtime pointer-look. Visited L1 → B1 → B2 → B1 → L1 → L2 → L3 → L4 → L5 with no teleport after the spawn. All eight escalator transfers included an uphill or downhill belt-carry interval with every walk key released.
- 6,564 consecutive source frames; 758.69788 m horizontal travel, 328.1925 engine seconds, maximum adjacent horizontal step 0.24050 m. At L5 the route reached the MỘT and TSUKI frontage. The capture reached its configured wall time limit (status 124) before the last TSUKI contact/interior and hot-pot checks. This is not a status-0 completion of the entire driver.
- The Lê Lợi doors were open 2.2 m on both leaves at crossing and reclosed. L4 garden opened +1.28/−1.28 m on both crossings and reclosed after each. Frame indices and image hashes are in [the trace summary](evidence/night-main-route-summary.json).
- The [uncut game recording](https://app.slack.com/archives/C0CRTBFTXMM/p1797267188580269) uses 416 × 234 source frames at 20 fps, reconstructed at engine pace, with no audio. Decoded views from eight points across it were visually checked. No hardware performance estimate is inferred from Chromium 158 SwiftShader. The external Google Fonts stylesheet failed on the cloud runner; fallback fonts were used.

Later lift, save, and targeted L5 checks are independent sessions, not continuations or cuts in that film. The **ÉTÉ prototype** is an independent optical test only and does not appear in this tested tree. Branding concepts are staging only, pending creative approval; no signage was renamed.

### Independent runtime lift check
Started at the L5 lift lobby with a separate QA fixture. With real browser inputs, called and boarded lift A, selected L1, rode down to L1, and walked out of the cabin. Verified the descent and L1 cabin exit in the continuous telemetry: frames 250 at y=19.77637, 275 at y=8.09204, and 300 at y=0.72; walking resumed out of the cabin by frame 324. The driver hit its wall-clock limit (124) on the last street-return segment at L1; outdoor return is not claimed in this run.

### Independent L5 final segment and L2 Save/Continue
- The L5 tail used a separate fixture at the exact position and heading where the long walk stopped. It is not a hidden cut, splice or extension of the one-take film. The tail passed (exit 0): 760 contiguous 416 × 234 frames / 38 seconds / 67.43103 m horizontally, maximum 0.21001 m per frame. With real walk input the TSUKI food stand stopped forward travel at z=5.79491, then the route went around it and through the actual TSUKI aisle to its sushi bar, back into the arcade, and into the hot-pot restaurant. Final L5 height check passed. Representative video frames and original Sushi and Hot Pot frames were visually reviewed. These are traversability checks, not a visual approval.
- L2 Save/Continue passed (exit 0): one known startup fixture, move 1.26 m and change facing, save and return to the menu, press Continue, then save again. The recorded position, yaw and pitch before and after Continue matched exactly (0 m drift). This does not verify other saves or the outdoor return after the lift. The evidence does not cover audio.
- [Exact evidence summary](evidence/night-l5-save-summary.json). Candidate NYKE artwork and the ÉTÉ debug sample were not part of production QA. Visual comparisons, all-floor re-review on hardware, variation and ambience, and chapter-wide regression remain open.

## Le Loi entrance comparison

Compared production `3de61f5` with the source tree of `ce4c636` at the actual /saigon entry. The post-change survey driver was also used for the earlier production bundle. [Original PNG pair before](https://vngnntdots.slack.com/files/U0CRT8G52T1/F0CSBB4SEUD/scammaze-le-loi-13h-3de61f5.png) · [after](https://vngnntdots.slack.com/files/U0CRT8G52T1/F0CS18TMW15/scammaze-le-loi-13h-ce4c636.png) · [all 14 PNGs and raw reports](https://vngnntdots.slack.com/files/U0CRT8G52T1/F0CTB6AT4HW/scammaze-le-loi-7-cap.zip) · [camera, hashes and measurements](evidence/le-loi-optics.json).

All seven pairs passed. Maximum absolute camera or projection component difference was 0. Fixed FOV 64°, 960 × 540, DPR 1. Recorded eye height cancels the standing motion and the post-change run reuses the measured exposure. Clock, weather, cloud, rain and ground wetness agree per pair. People, individual raindrops and traffic remain live. The environment was Chromium 158.0.8127.0 with SwiftShader on INTEL(R) XEON(R) PLATINUM 8573C. The optional Google Fonts stylesheet request failed in the preview. No external image or lettering was pasted into a frame.

| Sightline | Calls | Triangles | Textures | Geometries | Median sync read ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| le-loi | 409 / 409 | 667197 / 667869 | 133 / 134 | 344 / 345 | 3364.4 / 8280.6 |
| day | 399 / 399 | 724977 / 725649 | 135 / 136 | 360 / 361 | 4962.1 / 8221.3 |
| oblique | 398 / 398 | 671019 / 671691 | 145 / 146 | 390 / 390 | 3778.1 / 6340.5 |
| outbound | 8476 / 8323 | 4759135 / 4046309 | 658 / 614 | 9037 / 8992 | 6250.8 / 4892.1 |
| evening | 399 / 399 | 724977 / 725649 | 686 / 134 | 9064 / 360 | 5294.9 / 4074.0 |
| night | 398 / 398 | 724945 / 725617 | 686 / 135 | 9065 / 360 | 3923.6 / 3669.4 |
| rain | 403 / 403 | 725621 / 726293 | 689 / 138 | 9069 / 364 | 5167.0 / 5848.1 |

All columns show before / after. The last rendered frame supplies Three.js object counts and the readback median uses five samples. The counts do not measure memory in bytes. ReadPixels serializes the software pipeline. These are neither GPU timings nor estimates of hardware FPS.

| Run | Valid views | Available memory at start (MiB) | Sampled browser peak RSS (MiB) | Ready (ms) |
| --- | --- | ---: | ---: | ---: |
| ON-01base | le-loi, day, oblique, outbound, evening, night, rain | 6168 | 3942 | 24810 |
| ON-01after | le-loi, day, oblique | 3948 | 2799 | 39354 |
| ON-01weather | evening, night, rain | 4094 | 2208 | 54432 |
| ON-01out | outbound | 6297 | 3974 | 31869 |

The first post-change browser closed while turning out to the street. Its three completed pairs are intact. The other four pictures were collected in separate launches without repeating those three. Memory availability, background CPU load, GPU uploads and shader warm-up differed across launches. The daytime readback slowdown warrants hardware profiling. No speed-up or memory parity claim is justified.

At the acute angle the shop window returns the opposite elevation while the bags remain visible. The white pinhole pattern on the approach screen and the night grid under the canopy are reduced. Joint beads and lamp pools are visible on the threshold. The sheltered stone has a weaker reflection than the exposed paving in rain. The canopy still reads as a dark fascia from below, especially in the rain view. Its backing and projected reflections need another pass. Thin bright edges still alias at this resolution. A04 provides exterior context. Its lens has yet to be calibrated.

### Reproduction

Use Node 24 with the locked pnpm workspace. Build each checkout independently with `pnpm build`. Serve each production bundle on loopback using `pnpm --filter @scammaze/game exec vite preview --host 127.0.0.1 --port 4173`. Run the same survey driver from the later checkout in both cases with Playwright and Chrome installed. Use two empty output paths.

```sh
export BASE=http://127.0.0.1:4173
export PLAYWRIGHT_MODULE="$(node -p 'require.resolve("playwright")')"
node apps/game/scripts/qa-saigon-centre.mjs --software --mode=entranceprofile --width=960 --height=540 --out=before
# Switch the preview to the later production build.
node apps/game/scripts/qa-saigon-centre.mjs --software --mode=entranceprofile --width=960 --height=540 --match=before/report.json --out=after
```

The focused checks cover site, mount, movement, L1 displays and the street probe. The 49 existing checks passed. The added probe suite passed all four cases after providing a gradient in its canvas double and narrowing the byte-array type. The full pnpm build then passed, including the production lab exclusion check. No editor export, Chapter 1 or tenant migration was involved.

## Lê Lợi canopy and paving · 15 December 2026

The [matched camera record](evidence/le-loi-canopy.json) compares the production build at `f45311b0ff36842c48df6eb1ce24790f179d0cdb` with the code tree `05e2784d69e80bd5fb2cd9701f08579208602338`. The three stops use the same `/saigon` approach at world feet (429.6, 0.16, −34.6), yaw −1.6852, pitch 0.042 and vertical FOV 64°. Each before/after pair matches eye, view matrix, projection, exposure, light and weather. Camera placement is limited to this diagnostic. The independent lift return tests movement.

Both builds rendered 1600 × 900 canvas PNGs in Chromium 149.0.7827.0 with SwiftShader on the same Xeon Platinum 8573C. The driver sets a 1.0 pixel ratio before warm-up and checks the drawing buffer. The runtime's automatic 1280 × 720 cap invalidated an earlier capture attempt. Neither build could fetch the Google Fonts stylesheet. Both ran with the available fonts.

| Light | Visual check | Draws before / after | Triangles before / after | Median sync readback, ms |
| --- | --- | ---: | ---: | ---: |
| 13:00 clear | Tie rods, upper glazing and cool stone courses are visible | 399 / 399 | 725,649 / 725,649 | 6,501.1 / 6,504.3 |
| 21:00 clear | The bright fanlight replaces the dark rectangle | 398 / 398 | 725,617 / 725,617 | 6,105.1 / 6,043.8 |
| 13:00 monsoon | The exposed plaza picks up more light than the sheltered landing | 403 / 403 | 726,293 / 726,293 | 6,083.2 / 6,085.4 |

The upper hall reads through the clerestory. The panel tint is subtle with the bright soffit behind it. The four nosings and Lê Lợi legend remain distinct at 21:00, though the underside of each step is dark. The rain view shows sky on the exposed bands and less sheen near the mat. Thin metal edges still alias at grazing angles. The reflection is a lighting approximation. These checks cover one near approach. Camera calibration to the real building and hardware GPU timing remain open.

The game package build passed TypeScript, Vite and the production lab exclusion check. The focused site, approved map, motion, mount, street probe and L1 display suites passed 57 checks, including upward rays through all six glazed bays and horizontal rays to both the fanlight and retained exterior nameboard. The earlier test double had the wrong material type and was corrected before the build passed.

With the respective production previews running on `BASE` and Playwright configured as above, use the same version of the driver for both runs.

```sh
node apps/game/scripts/qa-saigon-centre.mjs --software --mode=entranceprofile --views=day,night,rain --width=1600 --height=900 --out=before
node apps/game/scripts/qa-saigon-centre.mjs --software --mode=entranceprofile --views=day,night,rain --width=1600 --height=900 --match=before/report.json --out=after
```

<a id="interior-walks-15-december"></a>
## Interior walks, 15 December

Production game on Chromium 158.0.8127.0 with SwiftShader. Use 13:00, clear, the debug HUD hidden and browser keyboard input with mouse drag. Each link sets the initial feet once. The two routes and the short correction check are independent. Local X and Z below use the mall origin (509.5, −33). The full walks ran at a reduced drawing buffer between stops. All PNGs came directly from the WebGL canvas at **1920 × 1080**, pixel ratio 1, without resizing. Original files and input logs are in the separate PR 26 interior evidence pack.

- [L5 start](http://127.0.0.1:4286/saigon?debug=1&hud=0&weather=clear&hour=13&t=500.14,-26.403&ty=22.12&yaw=.813&pitch=-.022). Look north along the central aisle. W from (−9.36, 6.597) past the tasting display to Z 3.607, then through the indigo screens to Z −2.283 and −3.522. A along the backs of the seats to (−12.714, −3.529). The 17 strides cleared the entrance, pods and rear aisle. All three seated counter guests loaded. The oblique view shows the occupied cushions and the gaps between backrests. The front view shows the counter light, fittings and the shadow on the timber. Fine links still alias on oblique edges.
- [L4 start](http://127.0.0.1:4286/saigon?debug=1&hud=0&weather=clear&hour=13&t=472.67,-32.62&ty=16.92&yaw=1.826&pitch=.065). W west from (−36.83, 0.38), turn south into the brewing bay at (−39.411, 2.687), S out, then west and north into the lounge at (−41.086, −2.446). Back out with S. W through the turn at (−47.812, 3.525) and along the book aisle to (−55.283, 3.518). The 39 strides left the route open. The lounge view shows fabric, pedestal bases and vertical light strips. At the book islands the exposed page tops, tilted covers and stepped spines were visible without a missing atlas.

### Runtime audio

The existing effects master was unlocked with Shift. The stereo WebM files are uninterrupted audio taps during the two threshold crossings. They contain no camera footage. L5 recorded four steps in 3.08 seconds. The field changed from atrium to gallery to dining, and stone became wood near Z 4.695. The late-field control fell from 0.423 to 0.13 and the dish layer rose from 0.181 to 0.86. L4 recorded six steps between the turn and the first island, entering the shop on wood near X −50.54. Its late-field control fell from 0.29 to 0.13. The software renderer stretched this recording to 29.10 seconds.

Both Opus streams decoded with two non-silent channels. Left/right peaks were −27.8/−28.1 dBFS for L5 and −27.3/−30.2 dBFS for L4. These checks establish signal, steps and region switching. Perceived balance and other acoustic regions still require listening in play.

### Corrections and scope

The first L4 pass exposed straws reaching through the display shelf and generic distant shelves. Sealed trays now have distinct instance keys. Served drinks retain their straws. Distant shelves use rows from the book atlas. The [short L4 recheck](http://127.0.0.1:4286/saigon?debug=1&hud=0&weather=clear&hour=13&t=470.08933,-30.31257&ty=16.92&yaw=2.439&pitch=-.081) starts at the prior counter stop. Compare `L4-02-brew.png` from the first walk with `L4-06-sealed.png` at the same stop. The cups now clear both shelves. Two backward steps with S to (−39.408, 0.448) and a turn towards the entrance show the continuous spine rows in `L4-07-distant.png`. The separate screen recording failed during export. Only the original PNGs, input log and two audio streams are included.

The game package passed TypeScript, Vite and the lab exclusion check. Targeted Vitest runs covered the acoustic field, Chapter 1 stride delegation, actual skinned guests, sushi, shelf clearance, atlas crops and display trays. The only network error logged on the instrumented L4 walks was the external Google Fonts stylesheet. L5 logged the same empty-response error without its URL. No shader failure surfaced. This scope excludes a full chapter run, lift A to the sidewalk, weather comparisons and performance measurements.

<a id="public-washroom-turn"></a>
## L1 public washroom turn, 15 December

The production game build passed, including TypeScript, Vite and the Chapter 1 lab exclusion check. The focused `washroom.test.ts` runs both detail tiers for all 15 WC rooms. It checks emitted fixture geometry in plan coordinates, a clear radius of 0.30 m in front of each basin, at least 40 mm between the stone and the stall footprints, and release of the basin instances. These are geometry checks. The gameplay check covers L1-13 only.

[Start in the L1 gallery](http://127.0.0.1:4286/saigon?debug=1&hud=0&weather=clear&hour=13&t=466.23,1.72&ty=.72&yaw=0&pitch=-.062) in the same production preview as above. Shift enabled the sound mix. W from (−43.27, 34.72) to Z 31.906. A to X −44.95 and W past the privacy return to Z 28.756. Turn towards the four stall fronts. Face north again and D to X −42.693. Turn towards the basins. Twelve strides, without repositioning. At Z 32.746 the acoustic field had switched from gallery to washroom. No item stopped the player. The oblique view showed the closed fronts, return and latches. The closer view showed the rims, taps, soap pumps and folded towels. Reflected strips show horizontal aliasing at shallow angles. The external font stylesheet returned an empty response.

The two screenshots are direct 1920 × 1080 PNGs. The separate 640 × 360 WebM starts after the sidestep and covers the last W and the turn. It is a single unedited capture with stereo Opus audio. SwiftShader delivered only 43 video frames. The final frame is at 59.26 s, the audio runs to about 61.9 s, and there is a roughly 17 s gap between two picture timestamps. Use the stills for detail. The metal panels show approximate environment highlights. The fixtures are static. No stall action or water simulation is included.

## L4 storefront details, 15 December

The NẾP centre entrance (L4-10) carries the approved two flat UNICOOL tiles, suspended beneath the lintel with more than 2.69 m of headroom; neighbouring portals, doorway and circulation stay unchanged. The retained PHÚC LƯỜI badge is used on the four drink-card illustrations, the table card, the machine and the tapered cup sleeves. The named drinks, closed display lids and served straws are unchanged.

In the original 1920 × 1080 checks, the illustrations and machine carry the same emblem, the sleeve mark follows the cup surface and both entrance tiles are readable. The three views are independent stops, not a continuous walk. No changes to GS36, the garden, or the lower-floor plan.

## COUCH and BEARD MAMA’S storefronts, 15 December

COUCH occupies the existing L1-08 bags storefront, a deliberate in-game placement. The monochrome parody emblem is mounted on the existing charcoal fascia and does not change the centre entrance or display glass. [The real reference](https://kenh14.vn/sau-thi-phi-chi-pu-rang-ro-ben-gil-le-ngay-khai-truong-coach-20171204172153127.chn) shows the Lê Lợi exterior, not an equivalent interior lease.

BEARD MAMA’S occupies the existing B2-06 pastry storefront. Its blue type, gold header trim, yellow counter face and round end badge use the [2022 Saigon Centre photo](https://www.trip.com/moments/detail/ho-chi-minh-city-434-16240989/) as placement cues. The cold case, menu items, collection counter and circulation are unchanged. Production build and 27 focused B2 dining, L1 display and gallery tests passed.

## BOSSY and LOUIS VUITUOI storefronts, 15 December

These are deliberate fictional placements, not real tenant-unit matches. BOSSY uses the LUNE garment bay (L1-15) and takes its dark lintel, illuminated letters and portrait display cues from the [2024 permanent BOSS storefront](https://znews.vn/anh-tu-thien-minh-ly-qui-khanh-du-le-khai-truong-boss-saigon-centre-post1510609.html). [Tam Sơn](https://en.tamsonvn.com/boss/) lists the actual store at L1-07. The screen uses an original stylized illustration and sits behind the existing side glazing, outside the door opening.

LOUIS VUITUOI uses the existing MAISON LÉ bag shop (L1-03), pairing the V3 mark with a dark wordmark on the retained light fascia. The [actual Saigon Centre boutique](https://shopping.saigoncentre.com.vn/vi/thuong-hieu/louis-vuitton) occupies L1-11/12/21. Existing shop IDs, layouts, floor levels, door openings, product displays, UNICOOL and GS36 are unchanged. The comparison PNGs use fixed in-game camera positions, not a continuous gameplay walk.

## CATINAT and LACROCS storefront details, 15 December

CATINAT uses HẠT (B2-23), a fictional café kiosk placement. The [real Takashimaya café](https://www.takashimaya-vn.com/ngay-hoi-thanh-vien-giam-them-10-tren-tong-hoa-don-cung-nhieu-uu-dai-hap-dan-khac/) and [photo of the B2 counter](https://duhinao.com/ban-do-katinat-quan-1-thanh-pho-ho-chi-minh) inform the dark teal header, ribbed wooden arches and walnut counter finish. Both existing cases, their pastry displays and the checkout positions are retained. The header remains suspended inside the kiosk footprint. The existing divider now displays café ordering graphics rather than unrelated GẠO artwork.

LACROCS uses VÂN (L2-17), a fictional fashion bay for the V3 crocodile and wordmark. The [brand locator](https://www.lacoste.com/us/stores/vietnam/ho-chi-minh-city/ho-chi-minh-city-5282) records the real Lacoste boutique as L02-11/12. The light fascia and deep green trim are a treatment for the game facade, not a verified match to the permanent storefront. Store IDs, glazing, openings, level datums and main circulation remain unchanged at both bays.

## LEAFY’S and JO MELON storefronts, 15 December

LEAFY’S is the fictional storefront applied to the XANH ĐẬM denim bay (L3-44), not a match by unit number. The [official distributor](https://www.acfc.com.vn/he-thong-cua-hang?brand=calvinklein.html) lists Levi’s Saigon Centre at L03-02, and [its 2017 launch coverage](https://vnexpress.net/nhieu-uu-dai-nhan-dip-levi-s-khai-truong-cua-hang-moi-tai-saigon-centre-3668197.html) describes the warm brown wood palette. The game treatment uses a walnut lintel and the V3 red leaf-shaped badge above the existing glazing.

JO MELON uses LINH (L1-14), a fictional fragrance shop. The [mall directory](https://shopping.saigoncentre.com.vn/vi/thuong-hieu/jo-malone-london) lists the real Jo Malone boutique at L1-15. The game uses the V3 cream-and-ink plaque, dark millwork and a matching tester graphic on the existing interior display where applicable. These are visual treatments, not storefront surveys. Glazing, openings, aisles, product fixtures, unit IDs and floor geometry are unchanged.

## FUJIFRAME and LONGJUMP storefronts, 15 December

FUJIFRAME uses the existing KÍNH electronics kiosk (L3-50) as a fictional placement. The [Saigon Centre directory](https://shopping.saigoncentre.com.vn/en/store-directory/fujifilm) lists the real Fujifilm at L3-K8. The two-sided white header and graphite rails are a game treatment, not a survey of the actual kiosk. Existing display units and aisle clearance are retained. Generic electronics on this one kiosk are replaced with compact and instant cameras.

LONGJUMP uses VALISE (L1-11), a fictional bags storefront. [Tam Sơn lists the real Longchamp at L1-03/04](https://en.tamsonvn.com/longchamp/). The retained glass, cream lintel and green trim take cues from the [2024 Saigon Centre opening photographs](https://www.lofficielvietnam.com/style/longchamp-khai-truong-cua-hang-mang-dau-an-can-ho-paris-ngay-trung-tam-saigon-cen). Existing doors and displays stay in place. Both new marks occupy a dedicated padded band below the previous atlas content; existing signs keep their pixel regions.

## CARATIER and HERMOOSE storefronts, 15 December

CARATIER is a fictional treatment of the ORBE watch bay (L1-10), not a replica of the real unit despite the matching number. The [actual Cartier watch space](https://www.thehourglass.com/en-SG/story/the-hour-glass-saigon-centre-ho-chi-minh-city) is one corner of The Hour Glass multi-brand boutique with a street entrance. Its cream stone, burgundy accent and light script inform the game's panel on the existing header and side blade.

HERMOOSE uses DƯƠNG (L1-32), a fictional cosmetic kiosk. The [distributor lists Hermès Beauty at Takashimaya](https://en.tamsonvn.com/hermes/), and [photos of the permanent counter](https://kenh14.vn/hermes-mo-gian-hang-my-pham-dau-tien-tai-tttm-takashimaya-sai-gon-20200106043944066.chn) informed its copper-orange header and light wood counter palette. The original count and positions of glass, door openings, product fixtures and stools remain unchanged. The two new marks occupy separate padded slots in the existing bottom atlas band; no prior artwork is cropped or overwritten.

## CHANELLÉ and BEARBERRY beauty signage, 15 December

CHANELLÉ is a fictional fit for the BÌNH MINH cosmetics storefront (L1-20). [Chanel’s locator](https://www.chanel.com/vn/storelocator/store/chanel-saigon-centre-69950/) identifies its real Saigon Centre location as Fragrance and Beauty, and [the 2017 launch coverage](https://www.elle.vn/tin-lam-dep/chanel-khai-truong-boutique-pham-nuoc-hoa-dau-tien-o-tp-hcm/) describes its black, beige and burgundy palette. The game reuses only these design cues, not its actual unit, entry or floor plan. Existing poster frames in this bay carry matching fragrance graphics instead of the old BÌNH MINH poster.

BEARBERRY is a fictional fit for the BLOOM open beauty kiosk (L1-35). [Takashimaya’s own beauty catalogue](https://online.takashimaya-vn.com/c/burberry-all-20000) confirms the fragrance range, while [the department-store directory](https://ivygo.net/takashimaya/stores/burberry) lists it on L1. The indigo-and-cream graphic scheme is fictional; no matching photograph of a permanent Saigon Centre counter was used. Existing cosmetic fixtures, glazing, floor-plan openings and walkways remain unchanged. The four new art rectangles are in a separate padded atlas band; no earlier rectangle changed.

## VERSNAKE and BASKIN RABBITS storefronts, 15 December

VERSNAKE is a fictional treatment of the AUBE fashion bay (L2-18). The [Versace locator](https://www.versace.com/vn/en/find-a-store/viet-nam/ho-chi-minh-city/ho-chi-minh-city-takashimaya-takashimaya-level-2-VN0000773437.html) confirms the category and level of the actual Versace Jeans Couture outlet at Takashimaya Saigon Centre, not that this game bay matches. The charcoal fascia, separate V3 seal and lettering, and bronze trim are an in-game fit, not an external storefront survey.

BASKIN RABBITS is a fictional fit for the DỪA dessert shop (B2-05). [FAHASA's dated 2019 partner listing](https://www.fahasa.com/baskin-robbins) records the former Baskin-Robbins at B2-6A. The pink-and-cream references are historical, not a current tenant claim. BEARD MAMA’S B2-06 stays in place. The existing case has a row of ice-cream tubs instead of generically repeated pastry props, and the cold-dessert menu and existing signs match the new name. Lease boundaries, casework footprint, glazing and doors remain unchanged.

## BASICS running storefront, 15 December

BASICS is a fictional fit for ĐƯỜNG CHẠY (L3-38), using the existing running-shop bay and V3 artwork. The [mall's ASICS listing](https://shopping.saigoncentre.com.vn/en/store-directory/asics) identifies the real unit as L4-08. That game unit is a service core and was not changed. A [2025 photograph of the Saigon Centre frontage](https://phunuso.baophunuthudo.vn/test-nhan-vien-ban-hang-tai-saigon-centre-sau-drama-thai-do-onitsuka-tiger-va-loat-store-bi-reo-ten-gio-ra-sao-193250821220826769.htm) informed the above-entrance placement, not the dimensions, position or artwork. BASICS gets a navy-on-cream sign on its existing header and small table plaques, with product-category labels on the existing shoe walls. The fixtures, glazing, openings, collision and route stay in place.

PASTA HERO and THE COFFEE MOUSE remain unplaced. [Basta Hiro](https://bastahiro.com.vn/en/location/) is an Italian restaurant at the real L3-26, but the game has a children's shop there, and BÙI is an existing café. The mall directory does not establish a matching Saigon Centre branch for The Coffee House. Neither mark justifies replacing a different programme or a finished café.

## FUJIFRAME camera fittings v3, 15 December

KÍNH (L3-50) keeps the FUJIFRAME header and its open shelves. The earlier stylised props are replaced with five authored display models, based on [Fujifilm X100VI](https://www.fujifilm-x.com/global/products/cameras/x100vi/), [X-T50](https://www.fujifilm-x.com/global/products/cameras/x-t50/) and the [instax range](https://instax.com/). Mats, shelf placement and clearances are retained; the new small plinths and cards sit on the existing shelves. Separate lens, metal and body finishes use the existing game material system. No studio render treatment, new shop sign, glazing, counter or route change is included. The optional jewelry part of the supplied V3 package is not installed.

## STARDUCKS café, 15 December

**Real unit L2-01 → corner beside the escalator landing, opening inward onto the public gallery → HẺM L2-32 in the compressed game plan → STARDUCKS.** The [mall directory](https://shopping.saigoncentre.com.vn/en/store-directory/starbucks) and [Starbucks Vietnam's locator](https://www.starbucks.vn/store-locator/) verify the tenant and current real unit. The [2023 L2 diagram](https://blog.rever.vn/saigon-centre-tat-tan-tat-ve-dia-diem-an-choi-mua-sam-ban-can-biet#so-do-saigon-center-map) locates the corner and escalator approach. The [branch frontage photograph](https://guidebold.com/guide/starbucks-saigon-centre-quan-1-tp-hcm/) informed the overhead sign inside the opening, wood-lined threshold, recessed bar, green backing and seating view. The game L2-01 is LÁI footwear; BỘT MÌ L2-04 is farther up the diagonal gallery. The former HẺM is the existing open café around this corner near the escalators. Its position and narrower rectangular footprint are the game's interpretation, not an exact lease survey. The name and approved parody artwork are used on the fascia, original coffee menu and cups; no real logo or reference photo was imported. The café's footprint, seed, opening, furniture locations and public circulation remain unchanged.

The two jewelry bays are not identified as real tenants. [The current directory](https://shopping.saigoncentre.com.vn/vi/thuong-hieu/beauty-box) and the historical B1 diagram show Beauty Box cosmetics at B1-09/10/11, not a match for the BẠC B1-11 game jewelry island. The historical L1 diagram shows several department-store jewelry counters, without an L1-34 assignment for the narrow ÉCLAT game island; no unique tenant match was established. Both retain their current fit-out pending identity evidence; no trays from the optional pack are installed.

## Style by CNJ jewelry island, 15 December

**STYLE by PNJ B105-2, Takashimaya B1 → department-store jewelry island beside the upper B1 escalator approach on the Nam Kỳ Khởi Nghĩa side → BẠC B1-11 in the compressed game plan → Style by CNJ.** The [PNJ location list](https://www.pnj.com.vn/blog/pnj-thong-bao-thoi-gian-hoat-dong-le-quoc-khanh-02-09-2023/) verifies B105-2, and the [operator's B1 sale notice](https://takashimaya-vn.com/en/be-your-own-style/) identifies it as a jewelry counter. The [2023 floor plan](https://blog.rever.vn/saigon-centre-tat-tan-tat-ve-dia-diem-an-choi-mua-sam-ban-can-biet#so-do-saigon-center-map) places Style beside the neighboring jewelry counter in the Takashimaya area. The [brand's opening photograph](https://www.pnj.com.vn/blog/style-by-pnj-tiep-tuc-trinh-lang-store-moi-dam-chat-style-tai-takashimaya/) shows cream glass-topped plinths, repeated gold arcs, a dark header and dark necklace stands. The game's position and six cases are an adaptation of that open department-counter arrangement, not an exact tenant survey or a match to real B1-11. Style by CNJ uses a new wordmark, original arcs and neutral jewelry props, without importing source artwork. The final name replaces the prior STYLO display name on the suspended sign, case fronts, center panel and drawing. The island seed, six glass cases, jewelry trays and walkways are unchanged; the optional ORBE jewelry kit is untouched.

ÉCLAT L1-34 is not assigned. [Takashimaya confirms Swarovski on L1 in 2025](https://takashimaya-vn.com/en/swarovski-mid-season-sale-up-to-30/), but the [archived counter photograph](https://maps.inmapz.com/takashimaya-vietnam-mall-4086462932-swarovski-41877504.48064) includes tall glass-backed display banks, not the game's narrow freestanding row. The [2023 map](https://blog.rever.vn/saigon-centre-tat-tan-tat-ve-dia-diem-an-choi-mua-sam-ban-can-biet#so-do-saigon-center-map) groups it with other jewelry counters; it does not identify ÉCLAT as any one of them.

## ADISTRIDE sports storefront, 15 December

**adidas L3-07–10 → wide sports frontage along the Pasteur-side gallery beside the atrium approach → LÀN 01 L3-39 in the compressed game plan → ADISTRIDE.** [The mall directory](https://shopping.saigoncentre.com.vn/en/store-directory) and [adidas's locator](https://www.adidas.com.vn/vi/stores/vietnam/ho-chi-minh-city/saigon-centre-mall-le-loi-ben-nghe-65/9990116892) verify the floor and addresses. The [historical L3 plan](https://blog.rever.vn/saigon-centre-tat-tan-tat-ve-dia-diem-an-choi-mua-sam-ban-can-biet#so-do-saigon-center-map) shows a long boundary storefront opening towards the gallery, and [the 2025 Saigon Centre opening photo](https://nguoidothi.net.vn/adidas-mang-brand-center-toi-viet-nam-khach-hang-co-the-tuy-y-bien-tau-cac-san-pham-48001.html) shows brushed silver framing, a blue light accent and an open view to the stock. In the game, LÀN 01 is the wide adjoining sport bay on the Pasteur row, not the real four-unit tenancy. It receives the approved ADISTRIDE mark, a silver-toned frontage, blue trim, category labels and matching table plaques. The neighbouring BASICS L3-38 and the L4 shop programme are unchanged; no brand logo from the real reference, shop footprint, doorway or fixture placement was imported or moved.

NYKE was reviewed separately. [Nike](https://www.nike.com/vn/retail/s/nike-saigon-centre) and [the mall](https://shopping.saigoncentre.com.vn/en/store-directory/nike) identify the real L3-3B/04/05/06 perimeter flagship; on the historical diagram, real L3-28 was a different interior store. SÓNG L3-28 remains the prior creative NYKE proposal, not a demonstrated position match, and was not changed in this pass. ÉCLAT remains unassigned.

## NYKE Pasteur storefront, 15 December

**Nike L3-3B/04/05/06 → outer gallery along Pasteur between the corner and adidas → CHỈ L3-40 immediately beside ADISTRIDE in the compressed game plan → NYKE.** The [mall directory](https://shopping.saigoncentre.com.vn/en/store-directory/nike) gives the full range, and [Nike](https://www.nike.com/vn/retail/s/nike-saigon-centre) lists L03-06. The [archived L3 plan](https://blog.rever.vn/saigon-centre-tat-tan-tat-ve-dia-diem-an-choi-mua-sam-ban-can-biet#so-do-saigon-center-map) places Nike between Levi’s and adidas, facing inward; the compressed game omits that separate neighboring Levi’s unit from this stretch. CHỈ is the apparel bay on this side of ADISTRIDE, facing the same public gallery. It is an adjacency and frontage match, not a replication of the four-unit lease. The [Nike opening photography](https://www.elle.vn/diem-tin/cua-hang-flagship-nike-dau-tien-tai-saigon-centre/) supported the dark glazed frontage, pale timber, rails and shoe walls. The approved NYKE artwork and orange accent are fictional. Existing fixture positions are retained; merchandising moves from denim to training apparel and shoes. SÓNG L3-28, BASICS L3-38, and ADISTRIDE L3-39 remain untouched. ÉCLAT remains unassigned.

## CNJ jewelry counter, 15 December

**PNJ L2-32/32A → central Jewelry Gallery inside the Zone A circulation → SAO L2-34, a nearby inward-facing jewelry bay → CNJ.** The [mall directory](https://shopping.saigoncentre.com.vn/vi/thuong-hieu/pnj) and [PNJ's opening notice](https://www.pnj.com.vn/blog/tung-bung-khai-truong-sg-centre-rang-ngoi-le-hoi/) verify the jewelry tenant. The [archived L2 diagram](https://blog.rever.vn/saigon-centre-tat-tan-tat-ve-dia-diem-an-choi-mua-sam-ban-can-biet#so-do-saigon-center-map) places the real counter in the interior jewelry group; [the reference photo](https://guidebold.com/guide/pnj-saigon-centre-quan-1-tp-hcm/) shows low illuminated cases and upright panels beside the escalator. SAO opens into the compressed interior branch near the Zone A lift and atrium, in an existing jewelry group with DIỆP. The alternate DIỆP faces the outer gallery; L2-32 in game is the separate STARDUCKS café. SAO is a smaller glazed game bay rather than the real open counter: keep its doors, glass, fixtures and aisle. The navy rounded panel, invented gold facet and white CNJ wordmark unify the sign and case fronts, with dark cabinet bodies, metal trim and original pale jewelry trays. No real logo or reference photograph is used in-game. DIỆP, STARDUCKS, and Style by CNJ B1-11 remain unchanged.

### QUACKOVSKI / L1-34
- Real reference: [Swarovski Takashimaya L1-128](https://www.acfc.com.vn/blog/he-thong-cua-hang-swarovski.html), in the fashion-jewellery grouping near the Zone B escalator on the historic plan. QUACKOVSKI adapts its program to the existing narrow L1-34 island; it is not a replica of the real unit or its trademark.
- The approved side-eye faceted duck and QUACKOVSKI wordmark appear on one counter-mounted graphite plate. Cabinet positions, envelope, circulation and the former ÉCLAT furnishing seed are unchanged. Clearer cases have lower-glare neutral lighting, silver trim and four original crystal tray arrangements. This change is separate from the B1 and L2 CNJ shops.

### L1/L4/L5 material pass
- From the Astra material checkpoint, the L1/L4 concourse stone and L5 limestone/terrazzo use controlled joints and lower-contrast variation. L4 bookstore and tea finishes and L5 dining wood show distinct grain and board lengths. The L4/L5 guard and handrail use brushed steel and clearer glass; camera positions, route geometry and retailer IDs are unchanged.
- Compared original production PNGs from the checkpoint at matched hallway/close viewpoints. The reclaimed checkpoint includes 18 matched pairs at 1600×900 and nine separate short keyboard checks, not a continuous all-floor run. This is not approval of the exterior canopy in night or rain; that was not part of this material pass.
- TSUKI's chair backs and cushions now use finer, position-offset weave, keeping the local welt aligned: no change to chair size, pose or collision. Matched original 1600×900 aisle/detail PNGs (zero camera matrix difference), plus a short real keyboard W walk of 2.68 m inside the dining room. The production run logged a Google Fonts network request failure but no WebGL shader or game error. These are local checks, not GitHub CI or a route through the entire mall.

### L4 adjacent homeware and collectible displays

- **QHOMIE, game L4-12.** [Saigon Centre's Qhome listing, L4-19B](https://shopping.saigoncentre.com.vn/en/store-directory/qhome) shows [ivory recesses, paired side lights and small sculptures](https://shopping.saigoncentre.com.vn/media/woin52ix/qhome-2.webp), [lidded porcelain](https://shopping.saigoncentre.com.vn/media/ouqc2cob/qhome-1.webp) and [blue tea services with gilt edges](https://shopping.saigoncentre.com.vn/media/0wnp2r1t/qhome-4.webp). The game uses rounded openings, stepped window plinths, a pair of ceramic songbirds and original underglaze patterns. Oak boards use the existing 165 × 1,720 mm finish. The listing's close-ups inform the displays. They do not document the full shop layout.
- **PLOP MART, game L4-13.** [Saigon Centre's POP MART listing, L4-19A](https://shopping.saigoncentre.com.vn/en/store-directory/pop-mart) shows [round display pads under yellow lights](https://shopping.saigoncentre.com.vn/media/ksgpiocz/6.webp), [boxed stock](https://shopping.saigoncentre.com.vn/media/dsddkpcl/8.webp), [groups of ceiling discs](https://shopping.saigoncentre.com.vn/media/kjgjma51/9.webp) and [light tiles](https://shopping.saigoncentre.com.vn/media/o3khu21q/2-1.webp). Original radio figures sit on silver rails above matching cartons. A charcoal ceiling frames the lights. The honed floor uses 600 mm squares with a 2 mm joint and resolves to stone for footsteps.
- Dimensions, patterns, colours and stock arrangement are design choices inside the existing fittings. This pass adds no reference photos or licensed figures. Signs, campaign posters, lease boundaries, collision, door openings and the public floor finish are unchanged. Nearby reflections can pick up the new displays.
- Local production QA on `/saigon` with clear weather at 13:00. For the hall view use `?debug=1&hud=0&weather=clear&hour=13&t=463.85,-38.99&ty=16.92&yaw=1.565&pitch=0.041`. The two interior stills use `t=457.51,-42.115&yaw=1.017&pitch=-0.125` and `t=457.51,-36.325&yaw=2.16&pitch=-0.111` with the same elevation and lighting. Compare 1600 × 900 game canvas PNGs against `1b5af13`. The capture script matched the idle eye height and exposure at readback. The view and projection matrices agree across each pair.
- The walk started once at the hall pose. Playwright sent D, W, two mouse drags, S, A, W, two more drags and S. Both thresholds were crossed in both directions. The trace covered 27.73 m on L4 at 16.92 m elevation. Movement used a reduced drawing buffer on SwiftShader, with native resolution for the separate stills.
- The game build and eight selected Vitest cases passed, including bounds and support checks for the merchandise and floor surface selection for footsteps. No page, local asset or shader errors were observed. The external Shojumaru font request returned `net::ERR_EMPTY_RESPONSE`. No listening test, video, mobile run or mall-wide benchmark was performed.

### B2 LOWLANDS COFFEE and public plan labels
- Real Highlands B2-15 → open café beside the bakery and public escalator aisle → game ĐÁ B2-30 → LOWLANDS COFFEE. The original ĐÁ seed and all fittings were retained; only cafe identity, drink menus and cup art changed. The LA MIE return artwork and QUÊ B2-15 are not subsidiary tenancy changes.
- See [Tenant crosswalk](TENANT-CROSSWALK.md) for real-vs-game anchors and unresolved candidates across all seven floors. SVG names use the public identity of the runtime fitted space. Existing fixture geometry, ID and use fields were compared against the previous exports and remain unchanged.
- **Later LOWLANDS corner pass:** the [Guidebold Saigon Centre branch photo](https://guidebold.com/guide/highlands-coffee-saigon-centre-65-le-loi-quan-1-hcm/) gives the corner-wrap timber fascia, dark ceiling, circular red sign and planters in front of the seats. The game adapts those cues with original LOWLANDS field marks, inside the B2-30 footprint. Three low fence/planter pieces are physical furnishings drawn on the B2 export; their ends leave the main entrance and escalator-side aisle open. A directed clearance check covers both routes. The old sign-only version is superseded. The [supplied LOWLANDS PNG](https://app.slack.com/archives/C0CRTBFTXMM/p1797344811367879) replaces the provisional field icon on the circular lightbox, counter, menus and cups. The atlas masks the artwork to the circle at its original aspect ratio; no raster tracing or redrawn lettering. The horizontal name, timber lamellae, furniture and plan remain unchanged.
- **ANNOM adjacent market/café:** real Annam B2-11/12 are paired in the official directory and archived perimeter plan. The game treatment uses B2-01 and B2-02 with their previous furnishing seeds, uses and approach. It adds a dark framed grocery/café header, grocery aisle markers with matching produce, bread, cheese and jars, plus café menu/cups, with the same ANNOM source raster on both entrances and the café counter, menu and cups. GOURMET and CAFÉ are separate descriptors, and menu items are still live text. The original artwork is [the PNG supplied in the project thread](https://app.slack.com/archives/C0CRTBFTXMM/p1797347753058469), preserved byte for byte. Other unresolved B2 candidates remain in the [crosswalk](TENANT-CROSSWALK.md). Original game geometry and unit codes have not been reassigned.

### B1-35 XYZ GRANDSTEP
- Compared the real ABC-MART B1-03 branch photo, the old floor plan and the game B1-35 sports-shoe bay. The in-game adaptation adds lit modular shoe displays with original sneaker variants and coordinated charcoal/lime display plinths. The XYZ GRANDSTEP sign and plinths use the [original PNG supplied in the project thread](https://app.slack.com/archives/C0CRTBFTXMM/p1797344643239069), not the off-branch typeset trial. The THẲNG furnishing seed, floor and wall fixture footprints, entrance and paths are unchanged. The B1 export uses the installed storefront name. Style by CNJ and all other B1 shops are unchanged.

### L1-18 RIVAGE travel display
- Adapts the verified TUMI branch reference with pale display modules, narrow metal uprights, separate carry-ons and backpacks, and warm light integrated under each shelf. Display items on the double-sided low cabinets use shorter silhouettes, leaving space below the cabinet tops rather than letting handles pass through. The existing RIVAGE name, façade, fixture/door footprints and circulation are unchanged. Other existing L1 labels, displays and map exports are untouched.

### L2-08 TRÀ VÀNG tea salon
- Based on the [TWG Level 2 branch photo and description](https://twgtea.com/en/locations/vietnam/twg-tea-at-takashimaya-vietnam-level-2), rather than the separate B2 takeaway boutique. Bronze-trimmed dark cabinet bays have original tea tins in six colours; the existing counter now has pastry glass and macaron trays. Existing tables carry small porcelain tea settings. The TRÀ VÀNG sign, opening, table placements, nearby aisles and both CNJ shops retain their previous positions and identities.

### Approved storefront batch 01: B2, L3 and the L5 dining pair
- Installed the four supplied 3:1 PNGs from [the approved Slack package](https://app.slack.com/archives/C0CRTBFTXMM/p1797348731717389) without redrawing or changing the original files. The shared sign atlas keeps their aspect ratio; the existing fascia, side blade where spawned, and BreadBark's bakery return have no new posts. Runtime directory and exported plan names agree. The original internal names, fitting seeds, doors, aisle positions and adjoining shops are unchanged. The real units are function/approach reference points, not one-to-one leases.

### Approved storefront batch 02: L1, L2 and L4
- Nine supplied 3:1 PNGs on the existing fascia and optional existing side blade, with one high suspended board inside the open L1 café. No new floor obstructions, no doorway relocation and no redesign. The public aliases and L1/L2/L4 SVGs use the same names, while internal fit-out seeds are unchanged. See the [batch crosswalk](TENANT-CROSSWALK.md#verified-locations-for-approved-storefront-batch-02).

### Approved storefront batch 03: B1, L2 and L5
- Updated the existing OWNDAZE corner/return/blade and internal logos, two retail entrances on the L2 turn, and the RẮC THÁI restaurant fascia using the four original approved PNGs. Door and fitting footprints and naming seeds remain unchanged. The public aliases and B1/L2/L5 SVG labels were regenerated. Did not change LỤC or LỐI.

### Approved batch 04 — B2
- Installed the two original supplied PNGs for B2, updated public names and regenerated the plan. No doors, room polygons, props or fixture seed changes. See [evidence and held candidates](TENANT-CROSSWALK.md).

### Approved batch 04 — L3
- Installed the two original supplied PNGs for L3, updated public names and regenerated the plan. No doors, room polygons, props or fixture seed changes. See [evidence and held candidates](TENANT-CROSSWALK.md).

### Approved batch 04 — L5
- Installed the two original supplied PNGs for L5, updated public names and regenerated the plan. No doors, room polygons, props or fixture seed changes. See [evidence and held candidates](TENANT-CROSSWALK.md).

- Signage batch 05: exact approved artwork at B2-17, the B2-27 counter plates, and B1-12 existing island header/counter. Keep all three counter placements and public routes; keep XYZ GRANDSTEP unchanged.

- Signage batch 06: PLOP MART at L4-13, exact approved image on the existing toy-shop fascia. SAHARA and BÔNG remain unchanged.

- Signage batch 07: SOLE HAAN at L2-26. Exact approved artwork on the existing shoe-store sign; existing doorway, shelves, and L2-27 unchanged.

- Signage batch 08: QHOMIE L4-12, exact approved image; no floor or route change.

- Signage batch 08: the 351F L5-17, exact approved image; no floor or route change.

- Signage batch 08: Christian Louboots L1-02, exact approved image; no floor or route change.

- Signage batch 08: Chloué L1-01, exact approved image; no floor or route change.

- Signage batch 09: GOGÌ HOUSE L5-11, approved image on the existing restaurant fascia, no change to service or seating.

- Signage batch 09: MANWOW L5-12, approved image on the existing restaurant fascia, no change to service or seating.

- Signage batch 10: majou L2-02, SANDRAW L2-03, LABEL LAG L2-05, GEOZ L2-22 and SJG L2-33 use the five approved PNGs and their existing fronts. The two short SVG title lines for each affected space follow the same runtime identity. Keep CNJ, BỘT MÌ, all showcases and routes unchanged.

- Signage batch 11: CONVERSTAR B1-29 (including existing counter labels and display panels), LUSSH L2-38, WEEKEND MAX MIRA L2-40, J!NX L3-02 and GASP L3-03. All names follow the approved signage and are synchronized to the public plan. ANN, OWNDAZE, BÙI and adjacent shops retain their approved designs. No layout changes.

- Signage batch 12: THE HOUR GLANCE L1-04, TEA WORTH GOLD L2-08, LONG GRIN L5-01, GENKYO SUSHI L5-23, BAIKO KEN B2-11, TSUKOJI SUSHI B2-12 and TSUKOJI GRILL B2-14 use seven original approved PNGs. GENKYO SUSHI uses an existing counter plate with a neutral SUSHI fascia; the grilled-fish and sushi counters have separate artwork. Keep the existing furniture, counters, food, TSUKI, and walkable routes; TEMI was not installed.

- Signage consistency follow-up: BAIKO KEN (B2-11), TSUKOJI SUSHI (B2-12), and TSUKOJI GRILL (B2-14) use their approved public identities on the existing curtain, counter, menu signature and backbar name. The previous build could show a new fascia over an old name on the curtain and counter. The three old internal fit-out seeds, dishes and category text, source PNGs, fascia, plan, fixtures and circulation are unchanged.

## CNJ L2-34: Saigon Centre counter signage reference

[Saigon Centre's tenant listing](https://shopping.saigoncentre.com.vn/en/store-directory/pnj) identifies PNJ. [A photograph of the branch's jewelry counter](https://guidebold.com/guide/pnj-saigon-centre-quan-1-tp-hcm/) shows a vertical dark panel behind the counters, an upright gold mark above ivory lettering, and smaller repeats on the counter fronts. CNJ borrows that hierarchy with original PNG artwork. The game's approved L2-34 is a glazed shop rather than an open kiosk, so it retains its existing door, glass, cases, and paths, with a small matching hall identifier on the lintel. Style by CNJ B1-11 is unchanged. The real photo is a reference, not a game texture.

## L1-04 watch-window lettering

At Draft PR #26 base `6570f83`, the Lê Lợi display still showed the fit-out name MÉRIDIEN in the central watch poster and side-niche captions. This pass reuses the approved THE HOUR GLANCE logo on those surfaces only. The shared gallery poster, watch illustrations, display fixtures, original fit-out seed, and storefront geometry are unchanged.

Compared two native 960 × 540 production-game stills at the same street pose (feet 438.025, 0.16, −45.45; yaw −2.071, pitch 0.12, clear at 13:00). Both projection matrices match. Idle eye height differs by about 0.10 mm; exposure was not locked. The old lettering is gone from the central poster and visible side niches; the small gold letters read best up close. Vite production build and 40 targeted tenant-identity and L1 display tests passed. This is a fixed-view lettering check, not a new gameplay walk, new storefront, or unrelated gallery review.

## L4 tenant-owned backdrops and checkout cards

The L4-13 wall bays no longer fall back to HÀ perfume artwork: the approved PLOP MART wordmark, original Radio Club figure and lit riser fill the existing display openings. At L4-12, the same legacy poster path now uses the approved QHOMIE mark above locally modelled porcelain on lit shelves. The checkout cards use their own tenant's artwork instead of the shared campaign atlas. The legacy poster art remains available in other parts of the mall. No lease lines, public routes, fitting footprints, fascia names or garden geometry changed.

Check from inside the two stores at 16.92 m, clear weather and 13:00. The PLOP MART camera uses feet (457.51, 16.92, −36.325), yaw 2.16, pitch −0.111; the QHOMIE checkout-facing camera uses (450.691, 16.92, −42.447), yaw 0.119429, pitch 0.04. This pass uses native 960 × 540 fixed-camera stills, not a new continuous route. TypeScript, Vite production build and the 58 focused gallery, tenant identity and sound tests passed. The storefronts were already counted.

## DIPTIC L1-16 fragrance display

The baseline native game view confirmed the reused HÀ perfume poster at the end of MOUSSE's existing bay. DIPTIC now uses its approved branding inside the two former campaign panels, with jade lacquer, a walnut ledge, an original oval flacon, and a candle pair. The [real boutique listing](https://shopping.saigoncentre.com.vn/vi/thuong-hieu/diptyque) and [opening photography](https://dep.com.vn/di-san-thu-cong-viet-nam-trong-the-gioi-mui-huong-cua-diptyque-tai-saigon-centre/) inform the material direction; this is not a surveyed layout or reproduction of the real logo. MOUSSE's stable seed, fascia, fixture envelope, shared poster art and route are unchanged. This bay has no separate checkout fixture.

Local production capture: /saigon, clear at 13:00, native 960 × 540. Rear camera feet (458.90, 0.72, −14.69), yaw −1.57, pitch 0.045; aisle camera feet (454.67, 0.72, −14.80) at the same orientation. This is a fixed-view check, not a new gameplay walk. TypeScript, Vite production build and 59 focused gallery, tenant-identity and L1 display tests passed.

## DSQUBED2 L2-35 denim fit-out

The L2-35 view displayed the generic NẾP campaign both on the back wall and through the right window. The [Maison reopening notice](https://www.maisononline.vn/blogs/news/dsquared2-the-new-spot-to-define-your-edge) locates the real Dsquared2 boutique at L2-30/31. Its [branch photographs](https://bazaarvietnam.vn/dsquared2-ra-mat-cua-hang-moi-tai-saigon-centre/) show muted finishes, metal rails, black track spots and pale timber tables. The game uses those cues with its own steel rails, washed denim, folded stacks, showroom looks and the approved DSQUBED2 artwork behind the rails and on the checkout. No real photograph is used as a texture. The game bay, XANH variant, window, door and collision/fixture footprints stay the same. Public campaign art and adjacent units are untouched.

Both local production stills from /saigon use native 960 × 540 at 13:00: (470.66, 6.52, −22.11) from the rear-display view and (470.70, 6.52, −28.17) from the L2 aisle, yaw 3.14159 and pitch 0.02. The entry view confirms the former NẾP panel through the right window is gone and the checkout mark matches the fascia. The baseline and candidate used the same fixed poses, not a playthrough. TypeScript, Vite production build and 60 targeted DSQUBED2, gallery, tenant identity and L1 display tests passed. This is a quality correction to an already counted storefront.

## L2 west fashion: majou, SANDRAW and LABEL LAG

The fixture audit found 2/3/4 stock NẾP poster bays respectively and one generic checkout campaign card in each shop. These existing fixture envelopes now use their own approved artwork and a product-led display. L2-02 majou uses pale oak, warm brass, handbag shelves and warmer dress colours, informed by [Tam Sơn's L2-19 listing](https://en.tamsonvn.com/maje/) and [the actual Saigon Centre boutique photo](https://www.lofficielvietnam.com/style/quy-co-paris-lang-man-mong-mo-hay-kieu-ky-ca-tinh-ca-hai-deu-co-the-voi-maje-va-sandro). L2-03 SANDRAW uses pale honed stone, dark rails, quieter tailoring and a low wood shoe table inspired by [the SMCP Saigon Centre opening photograph, page 10](https://www.smcp.com/app/uploads/2021/01/smcp-2020-q4-sales-presentation.pdf#page=10). L2-05 LABEL LAG uses silver and concrete-look panels, blue glass and a curation of handbags with a cool-toned streetwear palette, drawing on [DAFC's L2-17 listing and retail concept](https://www.dafc.com.vn/en/product_brand/label-lab/). Those real lease numbers are not the game units. No reference photograph is copied into the game; exterior signs, geometry, fixtures' footprints, shared poster art and circulation are unchanged. All three identities were already counted.

Verified in the local production build at /saigon in clear weather, 13:00, native 960 × 540: majou (433.68318, 6.52, −13.42429), SANDRAW (438.64772, 6.52, −20.47219), LABEL LAG (448.57005, 6.52, −37.60233), each yaw 1.07105 and pitch 0.03. All three had settled retail detail, recognizable shop art and merchandise, and no visible NẾP on the inspected surfaces. The diagnostic camera used the game's interior rendering layer to hide offscreen city rendering; this is not a player route, a capture of the exterior, or an adjustment to shipping camera behaviour. Baseline counts came from the existing fixture code and plan, not matched screenshots. TypeScript, Vite production build and 63 scoped west-fashion, DSQUBED2, gallery, tenant identity and L1 display tests passed.

## AZUKI SORA gelato counter at B2-19

The existing ĐẬU dessert bay next to YUMAZAKI uses original AZUKI SORA artwork on its fascia and refrigerated counter, plus an illustrated **MATCHA / MÈ ĐEN / ĐẬU ĐỎ** menu on the rear kitchen. A single low row of steel gelato pans replaces the three-tier pastry tray arrangement. The aisle, walls, fixture footprints and ĐẬU furnishing variant are unchanged; no new collision shape was added. The [Takashimaya December 2026 floor directory](https://takashimaya-vn.com/wp-content/uploads/2026/11/B2-100.jpg) and [historic Saigon Centre branch photograph](https://media.balodeplao.com/images/azabu-sabo-bldl01.jpg) inform the neighborhood, product, and materials, not the lease number or a copy of the real mark.

The production `/saigon` build was inspected at 960 × 540 with retail fully hydrated (queue −1, waiting 0). Fixed diagnostic views: aisle (460.8, −9.08, −28.6), counter (460.45, −9.08, −23.97), and pan detail (461.6, −9.08, −23.24), all aimed toward the bay; these are stills, not a gameplay walk. Read the counter and fascia marks together with the warm menu image; allow the separate menu texture to load before judging the initial wide view. TypeScript, Vite, and 63 targeted tests passed, including B2 aisle/counter clearance, fascia and menu dispatch, and absence of generic pastry trays for B2-19.

## RIMORA L1-09 luggage and LUSSH L2-38 bath displays

Paired fixed-camera baseline checks showed the generic HÀ / ÉDITION I perfume art in both unrelated stores. The existing campaign slots and checkout branding now use the already approved RIMORA and LUSSH artwork. RIMORA's wall and cabinet displays use aluminum tones, visibly ribbed cases and limestone-like backings, informed by [RIMOWA's Saigon Centre locator](https://www.rimowa.com/us/en/storedetails/ho-chi-minh-city/rimowa-store-saigon-centre-45) and [a branch photograph](https://bazaarvietnam.vn/wp-content/uploads/2022/03/BZ-vali-rimowa-mo-concept-store-dau-tien-o-vietnam-1.jpg). LUSSH uses separate cut soap, bath spheres and black sample-pot silhouettes on warmer timber stands with dark backing, informed by [the actual L2 branch launch](https://www.lushvietnam.com/pages/opening-lush-saigon-centre). No photograph or original commercial logo is added. The game bay positions, furnishing variants, fascia artwork, facade and circulation are unchanged; the shared HÀ artwork is not modified.

The fixture tests cover all three RIMORA campaign slots and all five LUSSH slots, both checkout signs, LUSSH's two window plinths and product clearance inside the existing fixture envelopes. The Lê Lợi street-glazing exhibits at RIMORA are unchanged.

Local TypeScript, the Vite production build, and all 68 focused tests passed. I inspected native 960 × 540 stills in /saigon after retail finished loading (queue −1, waiting 0), at 13:00 in clear weather. Fixed rear and checkout poses: RIMORA (457.86, 0.72, −22.70), (458.18, 0.72, −23.30); LUSSH (459.75, 6.52, −7.90), (459.32, 6.52, −6.24). Both checkouts showed their matching brand and the inspected backdrop surfaces no longer showed HÀ. The capture selected the built-in interior rendering layer and did not change shipping behavior; this is not gameplay, a performance benchmark, or full-mall acceptance.

## L3 sports row checkout placards

BASICS (L3-38), ADISTRIDE (L3-39), and NYKE (L3-40) all showed the same red NẾP / THE FOLD campaign card beside the terminal. The existing cards were replaced in place with a compact plaque using each game's established fictional mark. Checkout bodies and POS equipment, paths, facade, sport shelves and shared campaign art were not changed. No storefront identity was added.

I inspected the same three before/after poses in local production /saigon at 13:00, clear, native 960 × 540 after retail loading settled: x=495.42/464.73/443.57, feet y=11.72 and z=7.82, yaw π, pitch −.18. All three checkout marks were legible and the former red poster was absent. Captures selected the built-in retail interior layer and are not gameplay. TypeScript, Vite production build, and 49 tests in six focused suites passed, including the route through familyCase and the unchanged fallback at a neighboring non-target fixture.

## L2 golf bays PAR & LONA and HAZZLE GOLF

The generic NẾP campaign slots in PAR & LONA (L2-06, wall/column 1/2, 2/1 and 3/0) and HAZZLE GOLF (L2-07, wall/column 3/1) are replaced in their existing woodwork envelopes using each game's approved fictional artwork. The [official Mark & Lona Saigon Centre opening](https://brand.markandlona.com/25w_vietnam_takashimaya/) describes a restrained neutral palette and backlit glass; the game uses stone, cool-lit glass and a narrow golf fitting stand with clubs. [HAZZYS Takashimaya](https://hazzys-takashimaya.com/) and its [location FAQ](https://hazzys-takashimaya.com/faq) identify the L2 golfwear destination, and the [store photograph](https://stylemagazine.vn/wp-content/uploads/4V0A1767.jpg) informs the separate warm oak and brass fit-out with heritage-toned polos, caps, and pouches. These are references, not texture assets or real marks imported into the game. Both existing sales tables remain in place; neither bay has a cash fixture. Game bay positions, fascia assets, glazing, fixture footprints, and circulation are unchanged; no identity is added.

I inspected three matched before/after frames from the local production /saigon build at native 960 × 540 in clear weather at 13:00. With the interior render layer selected and retail waiting at zero, the PAR left wall and rear/right corner showed all three stale panels gone, and the HAZZLE left display showed its matching mark. Positions at feet y=6.52: PAR near (450.212, −48.498) and (450.351, −48.752); HAZZLE (454.235, −57.535) [x,z]. No gameplay route, deployed environment, or final performance acceptance claimed. TypeScript, Vite production build, and 69 tests in seven scoped suites passed.

## CÔ SÀI THÀNH B1-13 perfume island

The game adds the original 2172 × 724 CÔ SÀI THÀNH mark to both suspended fascia faces, both faces of the existing portrait divider, and the four sales fixtures' case faces and tester topper cards. The former mint BÌNH MINH ads and lingering ÉAU-facing labels in this room are replaced by a cream/plum illustrated perfume treatment and new amber, rose, and plum flacons, lined tester flights and blotters. The center panel's silk folds and bottle silhouette are local game geometry rather than stretching the horizontal sign or importing a real advertisement. The [Takashimaya floor map](https://takashimaya-vn.com/floor-map-vie/), [Hoarient's heritage account](https://misssaigon.com.vn/pages/ve-hoarient-nuoc-hoa-miss-saigon-miss-vietnam), and [SCC perfume range](https://saigoncosmetics.com/premium-perfume/) guide the local merchandising direction, not the approved map geometry. ÉAU still drives the original seed 608; the footprint, fixtures, orientation, circulation and neighboring B1 identities are unchanged. No cash fixture was added.

Local TypeScript, production Vite build and 68 tests in six focused suites passed. In production /saigon I compared the east straight-on and southeast oblique views with the original, then inspected the opposite approach across the escalator. Native fixed-view 960 × 540 PNGs, 13:00, clear, B1 in view and retail queue settled; the three candidate views used the game's normal interior layer selection. At feet y=−4.28, x,z were (479,−51.6), (475.9,−56.3), (467.4,−54.9). Fascia, portrait, case fronts, and tester cards show the matching mark; the mint BÌNH MINH cards are gone from these views. Close-read scent captions were not a pass criterion at this resolution. This was a scoped visual check, not a gameplay run or full-mall acceptance.

## MIRROR CRATE B1-32 cosmetics

The old GƯƠNG bay had repeated fragrance cartons and generic HÀ campaign ads. MIRROR CRATE uses its original 2172 × 724 mark on the existing fascia, three legacy campaign slots, the sales island, and the checkout. The display scheme uses cool-white shelving, limited blush and lavender accents, an anthracite header, and four individually constructed product groups: lip colour, cushion compacts, skin care and masks. The [exact Beauty Box interior](https://haivu.studio/interior-photography/beautybox-takashimaya) and [official branch listing](https://beautybox.com.vn/stores/BG004) inform the department-store visual language, not a copied tenancy footprint. The room retains the GƯƠNG furnishing seed 916, geometry, cosmetics use, six wall fixtures, sales table, cash fixture and circulation; no neighboring store, artwork or shared campaign asset is changed.

On the final production build, I compared the near and hall-facing views with GƯƠNG and also inspected the oblique aisle. The two wide views showed the new fascia and fixture marks, and the oblique view confirmed the checkout and product categories. I increased shelf density after the first review: alternating tester flights and closed stock cartons fill the long shelves without returning to rows of identical perfume boxes. All three final native 960 × 540 fixed views were captured with the normal in-game interior layer selection at 13:00, clear, with retail settled. Feet y=−4.28, x,z (509.55,−21.59), (506.80,−21.59), (511.40,−24.58). No visible HÀ campaign art remains in the checked views. TypeScript, the production Vite build and 63 tests in six focused suites passed on the exact final source. This was not a gameplay run or full-mall acceptance.


## ANNA COQUELLE B1-28 womenswear and accessories

The original 2172 × 724 ANNA COQUELLE ribbon mark replaces the suspended fascia, blade faces, rear lockups, two tenant-only campaign panels, the glazed-window arch and plinth labels, tabletop cards and the POS face. The actual [Annacoco Takashimaya project photos](https://www.indochineart.com/en/projects/annacoco) inform the fluted rose cashier front, warm white niches, slim brass rails and oval mirrors. Three existing wall units have 12 original hanging tailored garments across blush, cream, plum and muted olive/taupe; original handbags remain on window risers and selected ledges. Arcade-facing glazing, existing paired arches, fixture positions, circulation, and ANN seed 915 and programme geometry are unchanged. The separate public B1 announcement strip and shared campaign artwork are outside this scope and were not touched.

## YVES ROCHEUX · B1-12 portrait and tester panels
- Reused the approved YVES ROCHEUX wordmark on both sides of the existing center screen and the two tester portraits at sales fixtures 0 and 3 instead of the generic BÌNH MINH campaign. Only these print surfaces changed; the existing shop fascia, counter fronts, other labels, mirrored hardware, assortment, footprints and passage widths were preserved. This is an existing identity correction, not another store in the tally.

### Visual check for the two B1 rooms
- In the final local production /saigon build I compared ANNA COQUELLE's arcade-facing front with the former ANN fascia and inspected the brighter clothing niches, handbags, artwork and checkout from inside. The paired window arches and original aisle line remain visible.
- I inspected the east and unobstructed west faces of YVES ROCHEUX's divider and a third view along the island. The visible mint BÌNH MINH panels are gone; the focused fixture test checks all four targeted prints, including both small tester portraits. Existing counter faces and fascia still use the same approved art.
- Native fixed camera PNGs at 960 × 540, 13:00, clear, normal interior layer and settled retail. At feet y=−4.28 the x,z poses were (506.29,−24.25) and (505.94,−30.55) for Anna; (479,−59.5), (470.11,−58.95) and (472,−64.6) for Yves. Clean TypeScript, 67 tests across seven focused suites, and Vite production build passed. This was a scoped visual check, not gameplay or full-mall acceptance.

## B1 footwear checkout cards

In /saigon the CONVERSTAR B1-29 checkout showed the unrelated cream HÀ perfume card and XYZ GRANDSTEP B1-35 showed the red NẾP card. The new tabletop plates reuse the approved game artwork for each store. Only the cards changed: the register, counter casing, approach, fascia, display fixtures, shared artwork and neighboring shops are unchanged. No identity was added.

I compared both exact old and new native 960 × 540 production views at clear 13:00, with normal interior camera selection and settled retail. Feet y=−4.28; CONVERSTAR x,z (521.1081,−34.355), yaw 0; XYZ (537.855,−20.4044), yaw −π/2. Both were pitch −.18. The old cards are gone and the new marks are legible beside the same terminals. The focused tests cover the two actual cash fixtures, their terminal/cabinet geometry and the unchanged legacy fallback in a control; 62 focused tests, TypeScript and production build passed.


### B1 Modernista — RECHÉRIE, PETAL WARDROBE, OVELA DENIM
- Maintained all original room geometry, fixture plans and passage widths. RECHÉRIE uses ivory/ink tailoring, pale oak and a small inset checked floor; PETAL WARDROBE introduces hanging patterned dress silhouettes and lilac/coral/saffron linens; OVELA DENIM adds layered indigo stacks, rails and light neutral layers. Replaced unrelated wall and cash campaign artwork with each tenant’s own approved supplied mark. The B1-07 and B1-09 existing blade faces retain geometry and carry their respective names. B1-08 and B1-10 remain unchanged.

I checked three actual storefronts and the matching stock and registers in production /saigon. Native fixed-view 960 × 540 PNGs at 13:00 clear, normal B1 interior layers, after the first retail load settled. At feet y=−4.28, fascia (x,z) for RECHÉRIE was (441.1772,−24.9406), PETAL WARDROBE (444.11,−35.43), and OVELA DENIM (455.4596,−48.9003). I also checked close in-shop views and compared the B1-06 and B1-09 front views, and the B1-07 close views, with the prior build. The original window frames, flooring boundaries and fixture plans remain; the checker insert is inside B1-06. The visible unrelated NẾP artwork inside the three selected rooms was replaced with their own identity. Some nearby unmodified bays still show legacy artwork and were not part of this check. All 71 tests across eight focused suites, TypeScript, and Vite production build passed. No gameplay, performance or whole-mall acceptance claimed.


### B1 Modernista — KITTY KENSINGTON, JOVENARA, HOI VAN

- B1-05 replaces the generic bag stock and unrelated HÀ campaign with floral totes and satchels, eucalyptus/ivory casework and original brand artwork on the existing front, blades, interior and counter. B1-08 uses oatmeal and walnut, tailored workwear and straight-leg pieces. B1-10 pairs warm oak and black ceiling rails with cobalt accents and softer draped stock. Exterior mounts and interior signs use the same three original images. The original SVG element attributes, room boundaries, fixture locations and circulation are unchanged.
- Checked production /saigon in normal B1 layer at 13:00, clear, native fixed-view 960 × 540. At feet y=−4.28, the front x,z poses were (435.0653,−18.6671), (448.8921,−43.1260) and (457.4859,−59.2337). Close native views show the new stock and identity-consistent branding in place of the earlier HÀ and NẾP campaign material. These were fixed camera comparisons, not a movement, performance or whole-mall acceptance run.
- All 65 tests across 10 focused suites passed, including the full retail sector load/retirement check and Style by CNJ. The existing CNJ label is read after the programme initialises; its name, artwork and fittings have not changed. TypeScript and the production build passed.


### L3 home concessions and café

- Three fitted bays got original art and distinct interiors without changing the approved SVG geometry, shop access, fixtures' footprints or public circulation. KOOK KRONIK uses walnut cases with steel, cast and enamel cookware. AKEMORI LINEN shows pale shelving and coordinated indigo, fog and cream bedding on the original three beds. MORIYUZU CAFÉ uses pale oak, sage, porcelain and original plated desserts; the original sign, service counter and backbar agree. L3-08 BÌNH is unchanged.
- Visually inspected the final /saigon production build at clear 13:00 with native 960 × 540 fixed frames. Feet y=11.72. Normal camera frontage poses (x,z) for cookware and bedding were (479.18,−62.23) and (504.33,−62.23); close interior views showed the cookware assortment and full bedding fit-out. The café header (431.4643,−1.0548) and counter (425.577,−3.5855) use the diagnostic interior layer to suppress the expensive exterior scene at the west frontage. No continuous gameplay or matched baseline claims are made.
- All 72 tests across ten focused suites passed, including retail load/retirement, floor drawings and previous B1 shops. TypeScript and production Vite passed. No benchmark or whole-mall acceptance.


### L5 adjacent sushi and hotpot rooms

- SUSHI SORIN uses its own fascia, window menu, service plate and backbar, with coral seating and prepared plates on the original counter and table layout. ASANOMORI uses its own fascia, window menu and host desk; timber, warm globe lights, red cushions and individual lidded pots distinguish it from its neighbours. Existing divided-broth tables, seating, prep stations and public circulation remain. No operational conveyor was added; TSUKI and GENKYO are unchanged.
- Viewed the final production /saigon on L5, normal camera at 13:00 clear, using original 960 × 540 fixed-view PNGs after settling retail. At feet y=22.12, the successful frontage poses x,z were (490.975,−61.43) facing the sushi room and (503.6,−60.58) facing the hotpot room. The tighter sushi pose avoids a corridor wall that obscured the further view. Close interior views checked the plated displays and existing divided-broth tables. These are diagnostic stills, not a movement or performance test.
- All 68 tests across ten selected suites passed, including retail opening/retirement, L5 dining and sushi, earlier L3 fit-outs and the floor plans. TypeScript and Vite production passed.


### B2 retail tea and craft cacao

- TEA WORTH GOLD BOUTIQUE uses the original open island with its two existing counters and opaque divider. One counter showcases packaged tea tins; the other serves takeaway and porcelain. Both branding faces and the checkout treatment use the B2 variant, while the L2 salon remains untouched. ALLUVERRA CACAO uses the existing four cases and divider for craft cacao bars, bright gift packs and sample trays. Its own print replaces the unrelated campaign. The 858-operation map, SVG geometry, fixture footprints and aisles remain unchanged.
- Inspected normal-camera production /saigon stills at clear 13:00, native 960 × 540. Feet y=−9.08. East tea frontage was (480.2,−59.51), with closer tins (477.42,−58.7); cacao frontage was (479.3,−52.005), with separate shelf views. The west tea angle intersects the existing escalator; it is not used as the lead image. These stills do not document a gameplay route.
- All 69 tests across ten focused suites passed, including actual retail build/retirement, plans, stock geometry and earlier L5 restaurants. TypeScript and Vite production passed.


### L2 bakery café and styling salon

- PAULIER reuses the existing café footprint, showcasing pastries and breads in lit cases, with dark blue cabinetry and matching fascia, counter and backbar artwork. ATELIER FINCH reuses the existing salon fitting points for individual black styling chairs, illuminated full-height mirrors, two wash stations, towels and a matching walnut reception. The original floor-plan element attributes, access and public aisles are unchanged.
- Inspected the final production /saigon images in original 960 × 540. The salon's normal-camera interior at (518.94, 6.52, −69.0) shows the complete styling row and new backwall branding. The bakery fascia and counter poses at (447.5103, 6.52, −26.0413) and (440.5238, 6.52, −29.8557) use the diagnostic interior layer; the visible sign, counter and pastry cases agree. These are fixed-camera images rather than a continuous gameplay or performance test.
- All 67 tests across 10 selected suites passed, along with TypeScript and production Vite.


### L1 paired skincare and fragrance counters

- CLEF DE SOIE uses faceted cream jars, tiered serum and lip testers, and two existing vanity points with plum/champagne fittings. ARMANNO PARFUM uses original fragrance flacons and charcoal/ivory counters with oxblood accents. Each fascia, counter front and tester sign agrees. LA PRÉLUNE remains between them and was not changed. The original counter envelopes, floor-plan geometry and public Lê Lợi route remain unchanged.
- Visually inspected the production /saigon build with normal indoor camera, clear at 13:00, native 960 × 540. At L1 feet y=0.72, front views (x,z) were (487.385, −38.100) and (503.865, −38.060). Close views (489.785, −39.550) and (505.450, −40.180) checked the different merchandise and matching signage. No isolated render layer was used. These are fixed views, not a continuous gameplay, collision or performance check.
- All 63 tests across nine selected suites passed, including the plan checks, L1 displays and retail sectors, plus TypeScript and the production build.


### L3 outdoor and running retailers

- KOLUVERRA uses the original five wall cabinets and slim display for outdoor jackets, folds, trail boots and backpacks, with coordinated forest/copper branding. HOKAVEN uses the six original wall runs, two window podiums and checkout for a blue running-shoe wall, separate road and trail displays, and a passive fitting gauge. Both use matching exterior and interior marks; fixture footprints and the public aisles are unchanged.
- Checked the candidate game in /saigon with normal indoor camera, clear at 13:00, original 960 × 540. At y=11.72, the front views (x,z) were (467.19, −62.58) and (519.02, −2.29); interior views were (468.99, −67.23) and (522.90, −2.27). The fixed views show the signage and actual fitted interiors, not a movement or performance check. The runtime preview bundles the exact game source and assets with the unchanged, previously built UI stylesheet; the standard production build did not complete on the capture machine.
- All 57 tests in eight selected suites passed, including both dedicated fixture sets, retail loading, L1 counter fixtures and unchanged floor plans. TypeScript passed.


### L2 citywear and knit-flat neighbours

- DENYRK reuses the original windows, rails, wall cases and till for structured coats, office skirts, four window mannequins and city bags. VIVELORA reuses its wall runs, two original window podiums, checkout and fitting seat for distinct knit flats. Their own fascia, feature prints and checkout branding agree. The SVG only changes names; approved thresholds, fixture positions and public aisle remain.
- Inspected normal-camera native 960 × 540 /saigon stills from the exact game source and assets with the unchanged compiled UI stylesheet. In clear 13:00 light at feet y=6.52, front (x,z) positions were (461.41, −26.34) and (470.24, −27.48); close interior positions were (460.505, −33.56) and (470.24, −31.61). These are fixed stills, not a continuous route. The renderer diagnostic build passed; no standard production build claim for this batch.
- All 54 tests across seven focused suites passed after lifting the fitting-seat leg start clear of the floor, including both new fitouts, previous L3 retailers and floor-plan checks. TypeScript passed.


### B1 office tailoring, capsule coffee and lettering isolation

- G2FOLD reuses the original windows, rails, stocked plinths and checkout for distinct officewear selections. NIOSPIRA reuses the service counter, three backbar runs and existing tables for capsule displays, demonstration machines and coffee tasting. Both storefronts agree with their new interior branding; original thresholds, fixture footprints, ceiling pendants and aisles remain.
- Verified native 960 × 540 fixed views in /saigon with the normal camera, clear at 13:00. At y=−4.28 the fronts used (488.265, −7.440) and (506.895, −6.130) and the close views used (487.885, −0.860) and (506.895, −1.650). The exact game renderer and unchanged UI stylesheet were used in the diagnostic build; no new full production build or gameplay run is claimed.
- Separated the G2FOLD stamp from the existing BOSSY campaign, and the KOOK KRONIK and AKEMORI LINEN stamps from the older garment campaign. No existing campaign artwork changed. Normal L3 frames checked both restored names; a structural column covers part of the Akemori icon from the selected angle, not the lettering. Automated atlas bounds now include hand-painted cells as well as supplied logos.
- All 59 tests across nine selected suites and TypeScript passed, including the new atlas isolation check and existing L3 home fixtures.


### B2 seated boat noodles and squid noodle counter

- SKIFF SIAM keeps the three kitchen runs, host, tables and booths, with small Thai boat-noodle bowls, skewer dishes and coordinated fascia, entry curtain and backbar artwork. MỰC ÔNG TÂM keeps the original prep line and service counter, with squid hủ tíu, original brick-red signage and matching ginger-gold counter inserts. Existing floor-plan geometry, doorways and CAY are unchanged.
- Normal /saigon diagnostic stills use exact candidate game source/art and the unchanged compiled UI stylesheet. Clear 13:00, native 960 × 540 at y=−9.08: SKIFF fascia (531.85, −11.65), interior table (538.10, −13.25), MỰC fascia (457.7615, −62.3611) and counter (456.162, −63.197). Confirmed the new SKIFF name on the original curtain and matching marks on the MỰC counter/prep run. These are fixed-camera views, not gameplay or a movement regression.
- All 50 tests across seven selected suites and TypeScript passed, including both dedicated food fixtures, the atlas, B2 dining and plans. The diagnostic game build passed.


### L5 ginseng gifts and gelato islands

- ROOTSEON keeps both existing market counters, replacing generic refreshments with tea tins, gift boxes and a small dried-root display. Moved the long-face logos clear of the existing bronze trim without moving the structure. iGELORA keeps its dessert island, with refrigerated pans for dairy gelato and fruit sorbet, coordinated menu cards, tasting accessories and its own matching front and counter branding. The 351F, escalator routing and aisle geometry are unchanged.
- Checked four native 960 × 540 stills, normal camera at y=22.12, 13:00 clear, in the exact-source /saigon diagnostic with unchanged compiled UI styling. Front views (x,z) were (459.25, −56.145) and (479.45, −40.685); close-up views (461.02, −54.15) and (477.22, −39.35). The ROOTSEON pillar masks one side at the lead approach but the other label is clear of the trim. This is a still-image check, not a continuous gameplay or hardware performance test.
- All 51 tests across seven selected suites passed, including both fixture sets, clearance to trim, existing dining tests and the atlas. TypeScript and the diagnostic game build passed.


### L3 sandals and tailored womenswear

- HAVATERRA keeps the original window plinths, wall displays and checkout, with beach sandals differentiated by strap and sole colour, plus matching facade and register marks. MIANVELL keeps its two window pedestals, wall runs, rails and till, with walnut and bronze fittings and a formal silk/wool collection distinguished by dresses, belts and folded clothing. The fascia, campaign backdrops and till carry the same name; original fixture footprints and aisles are unchanged.
- Inspected four native 960 × 540 stills in the exact-source /saigon diagnostic build with unchanged compiled UI styling. Normal camera, clear at 13:00, at y=11.72: front positions (x,z) were (519.04, −28.125) and (519.02, 4.575), interior positions (524.10, −28.125) and (524.25, 4.58). These fixed stills do not constitute a gameplay, movement or frame-rate check. No full production build claimed for this batch.
- All 52 tests across seven focused suites, including the two new fixture sets, retail/atlas and floor-plan checks, and TypeScript passed. The diagnostic game build passed.


### B1 occasionwear and L2 pleat studio

- CHILVANA reuses the original seven wall cases, rail, two plinths and checkout. Distinct satin dresses, fabric swatches and occasion clutches share the emerald fascia and both backdrops. The original 7.7 m entrance, fixed windows and neighboring tenants were not edited. PLEAT KOVIA reuses six wall runs, two window podiums, two rails, its display plinth and checkout for accordion-pleated apparel and matching plaques. Both SVGs change only the two displayed names.
- Inspected four exact-source /saigon diagnostic images, unchanged compiled UI stylesheet, original 960 × 540, normal camera at 13:00 clear. CHILVANA y=−4.28 at (467.49, −64.35) and (467.49, −71.42); PLEAT KOVIA y=6.52 at (517.20, −57.425) and (524.30, −57.425). The entrance, collection, matching fascia/counter and characteristic pleats are visible. These are fixed stills; no continuous route or hardware benchmark.
- All 32 tests across nine suites, including both fixture and branding sets, drawings, retail and atlas checks, passed. TypeScript and the diagnostic game build passed; no standard production build claimed for this batch.


### L3 porcelain, L4 luggage and separate sign artwork page

- NORIKASA keeps all three original island cabinets, with separate dinner plates and nested bowls, tea sets and gifts. The suspended band and six cabinet marks agree. SAMSONIVA keeps the original six wall cases, two window displays, two-sided cabinet and till, with distinctive molded-shell and soft rollers, caster sets and telescopic handles. The L4 garden, route and bay geometry were not edited.
- New marks use numbered 3:1 cells on a separate, lazy 2048 × 1024 artwork page. Existing print positions and UVs are unchanged. Verified 300 bounded positions and padding by test; visually rechecked HAVATERRA's legacy fascia and register from the same build that rendered the new two signs.
- Inspected five original 960 × 540 stills in the exact-source /saigon diagnostic with unchanged compiled UI styling, normal camera and clear 13:00. NORIKASA y=11.72, (x,z) (486.275, −55.42) and (486.275, −58.59); a structural column blocks part of the distant view, not the nearer sign and product view. SAMSONIVA y=16.92 at (487.6, −6.975) and (485.7, −3.348). Legacy HAVATERRA y=11.72 at (519.04, −28.125). Static views do not count as gameplay, collision route or a hardware benchmark.
- All 27 tests across nine suites passed. TypeScript and the diagnostic game build passed after removing an unused import; no standard production build claimed.


### L1 essence, L2 eyewear and three past signage corrections

- ESSELYRA retains all four original sales counters and the screen, using frosted essence bottles, raspberry lacquer and a crystal relief. The two fascia faces, counter/riser artwork and both screen faces now agree. APERTURE & BOW retains its three glass cabinets, adding own acrylic/titanium frame collections, mirrors, and matching fascia and sales faces. No lease, fixture position or aisle changed.
- OWNDAZE now uses the existing approved artwork in its rear optical display and over the old MẮT headline on the original portrait; the portrait, other fixture titles and small SÀI GÒN / 01 remain. Both BreadBark backbars read BreadBark, replacing the old LA MIE name; the existing MEAT & MATE main sign now agrees with the near curtain. These three corrections do not add new retail identities.
- Inspected nine normal-camera 960 × 540 stills in exact-source /saigon diagnostic with the unchanged compiled UI stylesheet, clear at 13:00. ESSELYRA at y=.72: (497.85, −28.9), (498.38, −33.64); APERTURE & BOW at y=6.52: (500.09, −38.8), (498.67, −40.2). OWNDAZE at y=−4.28: (494.65, −37.16), (500.34, −27.44). BreadBark and MEAT & MATE at y=−9.08: (493.02, −25.94), (499.32, −25.94), (531.3, −34.10). These stills are not traversal or performance tests.
- Passed all 33 tests across ten selected suites. After correcting the previous regression expectation for BreadBark's old name, the four focused identity/dining suites passed all 44 tests (there is suite overlap). TypeScript and diagnostic Vite passed for the game candidate; the later test-only expectation change did not change the captured binaries. Full standard production build not claimed.


### Five storefronts: B1 travel and flats, B2 dining and patisserie, L2 print apparel

- BRISCOVI uses its existing double-faced divider and four cabinets for textile luggage, soft holdalls and stitched leather trims; no hanging fascia was added. JACQORA keeps its four wall displays and consultation fixture for ballet flats and loafers with its own fascia, header and checkout marks. TRUFAVO keeps its original dining seats, prep positions and serving path with copper pendants, pasta dishes and matching host, fascia and cookline. CHÂTEFRAIS keeps its chilled case, shelves and backbars for layered cream cakes, berries and gifts. MARIVEKKA uses original angular petal art on its existing hanging sign, displays and garments; no transferred brand pattern. Existing plan faces, access and fixture positions were retained.
- The first render exposed the small CHÂTEFRAIS counter plaque behind its timber slats. The plaque mounting and overlay were moved just in front of the trim, without changing the slats or counter envelope. The final native case and fascia shots show the same readable sign on the counter and matching backbars. Added a clearance assertion and reran all nine affected tests.
- The first normal-camera pass reviewed 10 fixed /saigon views, including product close-ups. The exact final diagnostics then reconfirmed all five storefronts plus the pastry case, original 960 × 540, clear at 13:00, normal camera, no isolation mask. Final (x,y,z) poses: TRUFAVO (518.4, −9.08, −23.085); CHÂTEFRAIS (516.75, −9.08, −26.76) and (522.94, −9.08, −27.12); BRISCOVI (440.96, −4.28, −25.10); JACQORA (450.555, −4.28, −25.62); MARIVEKKA (503.98, 6.52, −28.08). These are static views on the game renderer with unchanged compiled UI styling, not a continuous route or a hardware benchmark.
- 71 tests across 13 focused suites passed. The 9 affected tests across three suites passed again after correcting the pastry sign's attachment. TypeScript and the exact-source diagnostic build passed; no standard production build claimed.


### L3 cookware and sneakers, L5 griddle dining, and L1 legacy street marks

- KIVAFER stocks the three original CHÉN island cabinets with cookware, nested pans and small air fryers. URBAN INNING adds original retro sneakers to the six wall cases and two podiums, with matching main and checkout marks and no copied team emblems. BOTEYORI retains the original window, open entrance, host, seats, flat-top kitchen, and pass positions; the new menu artwork, plated okonomiyaki and warmer finishes agree across those public surfaces. No approved floor geometry or neighbor identity changed.
- The four existing Lê Lợi fascia faces now identify Chloué, Christian Louboots, LOUIS VUITUOI and THE HOUR GLANCE. The existing windows and three first niche marks agree; the already-correct watch niche campaign is retained. The VUITUOI fascia uses warm legible type against the dark surface, with the approved dark artwork preserved in its lit niche. THE HOUR GLANCE remains intentionally understated and reads better from closer to the window than across the road.
- Scoped tester marks use the confirmed public HERMOOSE and BEARBERRY identities, while preserving the case logos, shapes and product stock. Focused tests count all six HERMOOSE and nine BEARBERRY calls and retain the neutral product captions. An aisle-on view was partly obscured by stock. In supplemental normal oblique views from clear standing positions, both corrected names were readable on separate sampled tester faces, without moving the products or relying on an isolation layer.
- Normal fixed-camera original PNGs at 960 × 540, exact /saigon renderer diagnostic and unchanged UI styling, clear at 13:00. New shop views included BOTEYORI front and pass, KIVAFER's successful center island shot (the alternate distant position was blocked by a wall and discarded), and both URBAN INNING front and stock. Reviewed the four individual street fascia views plus an overall Lê Lợi view. Static images do not claim a player walkthrough, standard production build or hardware benchmark.
- All 69 checks across 12 selected test suites and TypeScript passed. The diagnostic Vite build passed.


### L3 juicers, digital watches and tennis, and gallery-side names

- HUROVA PRESS uses original slow-press machines, separate juice and pulp cups, and demonstration stock on the unchanged wall and island units, with matching fascia, demo cards and till. CASIQO keeps the original two rows, four display cases and double-sided spine; adds molded digital watches, resin and metal bands and consistent signs, not a new hanging fascia. WILVEX TENNIS keeps the original seven fixtures, showcasing original stringed rackets, ball packs, and a non-interactive stringing display with matching divider and counter branding.
- Corrected the existing gallery-side/rear text plates for LOUIS VUITUOI, THE HOUR GLANCE, COUCH, RIMORA, GIORDANOVA LADIES, FIVA and GENKYO SUSHI without changing positions, sizes, generic headings or art. Both detail states now resolve the same public names. All seven sampled side views show the correct name; tests cover the ten repeated plates. Separate orange campaign inserts still show legacy NẾP inside the two L3 displays. Those four tenant-specific inserts are a distinct follow-up, not accepted or changed here; the tall public atrium watch banner is outside this correction.
- Reviewed 13 fixed 960 × 540 original stills with normal indoor camera in exact-source /saigon diagnostic, unchanged UI styling, clear 13:00. Two views per new tenant and one per corrected alias. Material styles and visible signage were checked; this is not a continuous walkthrough or hardware benchmark. The only dimensional adjustment was lifting HUROVA's back board 4 mm off the floor without changing the original footprint or stock height.
- All 78 tests across 14 focused suites and TypeScript passed after confirming the original HUROVA entrance dimension and the CASIQO row ordering. The diagnostic Vite build passed; no standard production build claimed.


### L3 home, build-toy and childrenswear islands; L5 udon service; L3 window inserts

- TAMONARI UDON adds original udon and tempura service goods, readable approach graphics and matching signs at the kitchen pass on the existing L5 bays and counters. The restaurant is historically inspired; neither a current unit number nor the current operation of the corresponding real outlet is claimed.
- JEN PELLO adds folded linen, fabric samples and branded cards to the original L3 trial-seat islands. BLOKONIQ shows original building kits and demonstration builds on both existing gondolas; BALIMIU KIDS adds original pastel coats, folded children’s wear and small boots to its preserved apron and rails.
- The two existing wardrobe campaign inserts per store in GIORDANOVA LADIES and FIVA use their respective approved brand artwork, not the generic orange NẾP poster. Existing glazing, apparel and display widths are unchanged. Public campaign graphics are outside this change.
- Personally reviewed ten original fixed-camera stills in the exact-source /saigon renderer diagnostic (normal interior layer, unchanged UI styling, 960 × 540, clear midday). The main signs plus product close-ups rendered for all four new identities, and the two L3 rear-shot stills verified the corrected campaigns through the glass. These are not a continuous walk or a hardware performance run.
- All 76 checks across 14 focused suites and TypeScript passed; the diagnostic Vite build passed. No source edits to map operations, collision layout, circulation, entrances, elevations, the L4 garden, or common architecture.


### B2 gift sweets; L1 fragrance; L2 watches; L3 keyboards

- SAOBITE reuses the two KẸO glazed cases and suspended sign, with original gift boxes, individually boxed sweets and samples, and matching body and face plaques. Existing food-market traffic and the two tills remain unchanged.
- TOREN NOIR reuses all four of the original fragrance counters plus the double-sided spine. Ebony, honed stone, separate scent trays and faceted bottles replace generic stock on these original units; fascia, spine and riser marks are consistent. The neighboring BEARBERRY counter is unchanged.
- THÀNH NHỊP keeps the original through island, mechanical clock, four cases and two display towers. Original analog dress watches use restrained colors and fitted trays. YAMAREI KEYS retains the music showroom envelope and positions; native stills show physical black and ivory keyboard samples and matching face/back graphics. No playable controls were added.
- Reviewed eight 960 × 540 original fixed-camera captures in the same exact-source /saigon Vite diagnostic with the normal camera, unchanged UI assets, and clear midday. Selected views show all four brands in the mall and detail views show gift samples, faceted flacons, watches and keyboard stock. The first wide TOREN view pointed across the aisle, so the closer branded view is the visual evidence; a visitor crosses the THÀNH stock angle, so the clear front is the representative view. No continuous run or performance figure is implied.
- 98 tests in 16 selected suites passed. After switching one SAOBITE test fixture to the actual ShaderMaterial type, the five affected tests reran clean, as did TypeScript and the exact-source diagnostic Vite build. Checked preserved source footprints, neighboring branding, art placement and unchanged map/collision data.


### B2 pearl tea, B1 leather accessories, L2 body care and L4 audio

- PEARL STEEP retains the original tea service opening and glazing, replacing generic coffee equipment and food poster with tea urns, three distinct milk/fruit/boba menu panels, separate cups, and coordinated wordmarks. The existing approach neighbor and circulation stay unchanged.
- EVORIAN LEATHER retains the original two cabinets and divider; shaped handbags, wallet samples and varied leather tones use the existing shelves. THE BOTANY ROOM keeps the original body-care island and adds body-butter jars, pumps, gift sets and one independently branded botanical campaign. Both ends use their respective owned art without new fixtures.
- BOSOUND uses its original shelves and demonstration plinths for portable speakers, soundbars, headphones and home-audio stock. Its independent fascia and point-of-sale art agree. This is an historical, documented L4 fit-out reference, not a claim about the current real exact unit.
- Personally reviewed normal-camera original 960 × 540 stills in the unchanged exact-source /saigon diagnostic. Reopened the same build per floor after the initial headless renderer closed on a deep B2 shot; no masked wall images or temporary camera settings were counted. The retaken PEARL standing shot reads the fascia and menu from the side, and a clearer counter close-up reads all three menu titles and the matching counter label. Separate entrance, case and/or stock views show the corresponding brand treatments for all four. Static views do not establish an uninterrupted route or frame-rate figure.
- 104 checks across 17 focused suites passed. The five Pearl tests passed again after making their stand-in shader match the actual Studio type, and TypeScript passed. The diagnostic Vite build passed; no map-operation, shell, opening, route, elevation, garden or common-architecture changes were introduced.


### B2 katsu sets; L1 travel leather; L2 comfort shoes; L3 die-cast displays

- KATSU IORI keeps the original doorway, warm dining booths and kitchen footpath, with breaded cutlet set meals, table goods and coordinated kitchen/host marks. MAVEMONT retains the existing glazed shop and twelve units, with original travel bags, zip goods and leather shelving branded at street, interior and till surfaces.
- NORDVELT keeps the shoe arcade's existing arches, plinth and checkout while refining comfort leathers and outsole details. TAMOTREK reuses all twelve display sections, fascia and divider for distinct fitted die-cast car exhibits, rather than a new furniture layout. The original walking space and access remain.
- The original CNJ L2-34 checkout card now shows the already-approved CNJ artwork, not the unrelated watch campaign. The three owned L1-04 watch wall portraits and original till use the matching THE HOUR GLANCE artwork. B1's Style by CNJ and shared L1 public atrium panels were not changed. Retained exact board and register positions.
- Personally reviewed eleven original 960 × 540 normal fixed-camera stills from the same exact-source diagnostic. Brief independent B2, L1, L2 and L3 camera sessions succeeded after the initial software-renderer session closed during a floor transfer. All four storefronts and their characteristic product display were visible; the watch wall and small till show the same watch campaign, and the CNJ till visibly reads CNJ. Fixed views are not a continuous walk or performance check.
- The 120 selected checks in 22 suites and the two dedicated brand-atlas consistency checks passed. After correcting the NORDVELT test's stand-in ShaderMaterial type, four affected tests reran and TypeScript passed. The exact-source diagnostic Vite build passed without modifying approved plan geometry, map operations, common architecture, door paths or the L4 garden.


### B1 walking shoes, L1 fragrance, L2 embroidered bags and L3 first walkers

- SOFTSTRIDE keeps the entrance, shelving and counter, adds coordinated plaques and three original cushioned walking-shoe shapes. PENWICK & ROWE uses four preserved trial counters and the divider for original rounded perfume bottles, numbered preview cards and blotter stock.
- THREADWING uses its existing four cabinet islands and divider for original cloth totes with colored handles and stitch detail. MIRUKO HOUSE retains the original open fixture silhouette and shows bib overalls, boxed linen gifts and first-walker shoes rather than repeating the adjacent outerwear mix.
- Only the original wall portrait boards in L’OCCITRINE and XERVOIX were rebranded to their respective supplied art. Board dimensions, casing, position, glass, function, and the shared public and neighboring campaign artwork are unchanged.
- Personally reviewed ten original 960 × 540 stills from normal fixed cameras in the exact-source diagnostic with unchanged UI styling. Both revised facing angles show the proper THREADWING merchandise and both MIRUKO HOUSE fixtures, and the four L1 views show the perfume island plus the two now-correct original wall campaigns. In-aisle and close merchandise views are from the same build; earlier wrong-facing snapshots were discarded. This is not a continuous walk or performance result.
- 90 checks across 15 selected suites and TypeScript passed on the exact candidate. The diagnostic Vite build passed. Map operations, door positions, fixture footprints, circulation and exterior architecture were not changed.


### Marine fragrance, woven bags, capsule exhibits and vintage eyewear

- CRESTVANE keeps both original perfume counters, with independently faceted sea-toned testers and approved repeated brand marks. LOOMFIVE uses its original two cabinets for structured pocket bags, padded crescents and gathered pouches, with the existing fascia and clear aisle retained.
- KAPSUMI presents original capsule shells and passive shop displays on the existing cases and service positions. There are no purchases, random outcomes or new interactions. SUNWINK STUDIO keeps its doorway, existing shelves, islands and checkout, with original vintage frames and matching plates.
- KENZOO reuses approved artwork on three original interior wall boards and one till. Its hidden rear street variant is held because the unchanged outer ORBITE façade blocks proof from the public side. CHARLES & NEAT replaces HÀ / ÉDITION I on five owned original boards and one till, retaining affected positions and sizes. No common public atlas treatment or unrelated storefront was changed.
- Personally inspected ten representative original 960×540 game captures at fixed normal-layer diagnostic poses. Eight unaffected views were captured on R2 (LOOMFIVE, CRESTVANE, KENZOO wall/till, CHARLES & NEAT wall/till, and KAPSUMI front/stock). The last two are from final R3 SUNWINK: the live optician gallery now renders the same new mark on fascia, both window plinths and the rear display, with tinted frames on the existing tray positions. R2 SUNWINK frames were rejected because the earlier production route still showed TRÒN. These are stills, not a continuous walkthrough or performance benchmark.
- Final R3 TypeScript check and 80 targeted tests in 14 suites passed, including the live gallery dispatch and window labels. Diagnostic JS SHA-256: `97146ba947393eb52ea26b19d764a60c933f3f801b59867acf56c77cc5778862`. This visual pass covers selected viewpoints only, not every stall, walking route or collision surface.

### Food Maison sweets, fragrance gifts, leather and drinkware

- B2 KISARAGI SWEETS uses the existing two-sided island divider and dessert cases: molded wagashi, dorayaki and boxed sweets without a new hanging fascia. L1 MAISON VERACIEL reuses the existing hanging sign and three perfume counters; new faceted testers, gifts and aligned branding stay in the original footprint.
- L2 MARLOW JUNCTION keeps the existing central divider and shelving and distinguishes leather stock by different stitching, leather tones and hardware. L3 STANVEIL retains all three cabinets, dedicated fascia and aisle; reusable drinkware adds independent lids, bands, loops and boxed display variants.
- Personally reviewed eight original 960×540 screenshots from normal-layer fixed diagnostic poses: two per tenant showing permanent mark and product samples. These are still images, not a continuous route. Names or campaign graphics outside the four tenant footprints were not changed by this pass.
- Final TypeScript and 74 tests in 11 suites passed; Vite diagnostic JS SHA-256: `b5a15cb466e1cd1db1133dd2bb691f679b21315e85ab2bf8872d458078293404`. The covered views do not certify the remaining mall, route regressions, or performance.

### Beauty testers, knit displays and occasionwear

- PRISM EDIT and SHIROMEI keep their existing tester and island fixtures. PRISM presents open swatch/SPF displays and a real mirror fitting; SHIROMEI presents lipstick, compacts and foundation samplers. The original tenant artwork appears on their visible owned surfaces.
- MAISON KIVARA gives the original rails and tables independent knits and folded textiles; KIDFOLIA gives the original fixtures older-child occasionwear, jumpers and folded lines, with marks on the existing plinth and divider. No shared campaign surface or approved circulation changed.
- Reviewed seven original 960×540 fixed camera views on the exact final bundle: PRISM from the clear north side and a tester close-up, SHIROMEI fascia and testers, KIVARA fascia and knits, and KIDFOLIA's divider and display. Rejected obscured early PRISM and KIDFOLIA angles; SHIROMEI was captured serially after a browser process ended prematurely. No moved fixture, masked layer, continuous play or FPS claim is implicit in those stills.
- Final TypeScript and 74 targeted tests in 11 suites passed. Diagnostic JS SHA-256: `1e96911d6dce8d5247bffb24c0e1d81a7d4dbbfb68d4a420e6fd98d2bd231fda`.

### Beauty tools, pearls and L2 tailoring

- B1 LUXI LOOP uses charging docks, cleansing pods and display wands on the three original vanity podiums. B1 NACRE LUCENT uses new pearl sets, the same glass cases and divider, and one consistent artwork lockup. Furniture positions, glass outlines and approaches stay unchanged.
- L2 CLOVETTA uses original tailored separates and window displays; RUNFIELD EDIT uses its existing display wall, easels, rails and plinth, with original garments and owned campaign art. Public campaign layers and unrelated stores are unchanged.
- Personally reviewed eight native 960×540 original screened views at fixed normal-layer diagnostic poses. LUXI overhead was verified from the clear south side on the same bundle; its first angle was obscured by the escalator and rejected. Remaining frames cover jewelry and both L2 stalls at a fascia and display angle. These are not a continuous traversal, a collision certification, or an FPS measurement.
- TypeScript and 76 targeted tests in 12 suites passed on the final build. Vite diagnostic JS SHA-256: `f1f3aa8166c50b32ecb2ba7d49ead23b2d87b5e89bed2bbde5c66023a8c0fc6f`.

### Matcha counter, gimbap, molded shoes and performance

- B2 NAGOLEAF MATCHA BAR uses the existing canopy, divider and paired service counters for ceramic tea bowls, tins, takeaway cups and fresh original matcha branding. TABBY ROLLS pairs house-made display rolls, tteokbokki and noodles with matching fascia, noren, menu and counter marks. Original counter dimensions, approaches and seat plans remain.
- B1 JELLY HOP uses the existing window plinth, walls and POS, with translucent molded footwear and independent lilac fascia. L4 ADISTRIDE PERFORMANCE is the upper sports division of the existing fictional L3 brand. Existing upper fascia, shelves and display tables carry its performance mark and distinct demo stock; no common atrium, landscape, circulation or L4 garden changes.
- Rejected first B2 frames: cookbook models had several circle-top radii specified as ratios rather than meter dimensions. Replaced the five absolute radii, and added mesh-bounds tests for all display variants; no change to any counter or case. Personally inspected **eight** original 960×540 frames from the final exact build, fixed native normal-layer poses, two per tenant showing primary and product views.
- Final TypeScript and 80 targeted tests in 14 suites passed. Diagnostic JS SHA-256: `0ba6a240edfca1b6cae4d322762e4f798a952c7be99065c06f3bf2c19aaab73f`. The images do not certify a continuous traversal, FPS, or every booth interior.

### Hair appliances, chronographs, golf separates and brush testers

- DYNAIRE uses original hair appliances and hands-on demo stands on the existing electronics displays. TACH HOUR uses timing-inspired watches, four case finishes and consistent marks on the existing glass cases and their two-sided divider.
- FAIRWAY LINE uses the existing folded and hanging displays for golfers. Review of the initial game render found a red NẾP campaign on that tenant's own divider. Both faces now carry FAIRWAY LINE in green and cream. The shared NẾP campaign, and the adjacent tenant displays, remain unchanged. A regression test checks both sides of each divider use the correct mark.
- WAVE BRUSH uses two existing counter footprints, including the payment terminal, with original bristle tester pairs and matching signs. Existing room placements and circulation are covered by per-tenant fit tests; approved map and public surfaces are unchanged.
- Personally reviewed eight original 960×540 normal-layer fixed diagnostic views. L2 and B1 checked on the exact final build; the four L1 detail/sign photos are from the immediately preceding build, whose only subsequent runtime changes are gated to L2-44. One B1 renderer session died before it could produce an image; both final B1 views were recovered on a serial run. Final strict TypeScript and 74 targeted tests in 11 suites passed; Vite diagnostic JS SHA-256: `d6f46015dd8f708aba6573cb7ee92dc67f8318015620d03f6e8fb55927a3a846`. No continuous walkthrough, FPS or whole-mall QA is certified here.

### Pantry gifts, kaya coffee, cheese tarts and tteokbokki

- B2 LEGUMI PANTRY retains both cases and their original positions, with nuts in glass jars and pouches. In-game review caught a residual GẠO backdrop on the pantry divider; both faces now use LEGUMI artwork in the same footprint. Shared GẠO campaign art is untouched; a dedicated test checks both faces.
- HOKKAI SWIRL uses original cheese tarts and soft-serve in the existing case. VICAYA CAFÉ uses original kopi and kaya toast on trays, while PEPPER BOX uses tabletop tteokbokki hotpots and a separate behind-counter cooking display. Existing glazing, seats, entrances, hood positions and aisles remain; no new buffet or cooking interaction.
- Personally reviewed eight normal-layer 960×540 stills. The two LEGUMI stills are from the exact final R2 build. The other six are from R1; the only subsequent runtime change was gated to the LEGUMI divider. Strict TypeScript, Vite and 74 tests in 11 targeted suites passed on the final sources; diagnostic JS SHA-256: `c6de9895234816451f9107eb0ef395c5075845fb34eca3d7bdf02ca8faee20e9`. These views do not certify a continuous walk, performance, or the remainder of B2.

### B1 handbag and occasion-footwear row

- BAGAMI and CROMELLO share no branding: original coral-and-charm displays and wine-and-metal-clasp leather cases use their existing shelves, counters and owned print surfaces. PAZELLE displays everyday dress shoes and low structured heels; MELISSE ATELIER uses translucent molded footwear in apricot and berry tones, distinct from neighboring JELLY HOP.
- Existing fixtures, the glass panels, checkout positions and aisles remain. The BRISCOVI/JACQORA neighbor regression now checks the original BƯỚC programme seed separately from the already released SOFTSTRIDE visible brand.
- Personally reviewed eight native 960×540 normal-layer fixed diagnostic images from the exact final build. Strict TypeScript, Vite and 86 tests in 10 targeted suites passed. Diagnostic JS SHA-256: `a06499329842a2055e3eb3066d8c35c8aac61b243d089952e7ee09bd12eeea8e`. Photos certify these displays only, not a continuous route or performance.

### B1 leather concessions and L3 trail and hat shops

- SABLUME's petal-flap city bags and CLARROW's stitched leather shoes keep their existing counters. An initial in-game review caught both old DA and DẠO hanging signs above otherwise correctly marked counters. Both original fascia faces now carry the correct supplied artwork; retail fixtures and aisle geometry remain unchanged.
- CLOUD TREK's segmented tread and cool display hardware read separately from the other shoe shops. FRESH BRIM places different caps and bucket hats on existing wall shelves and rail stands with consistent logo. The first fascia view was partially blocked by a column; the approved angle shows the complete shop name.
- Personally viewed eight valid native 960×540 stills: final R2 B1 and FRESH BRIM fascia, and L3 stock and CLOUD TREK in the directly preceding build; subsequent runtime edit was gated to the two B1 islands. Final strict TypeScript and 60 targeted tests in six suites passed. Diagnostic JS SHA-256: `d016cf27aa3d324d8438618ba296165b183e876a002d78a643eaceb2fdb8630a`. No continuous run or whole-mall acceptance claimed.

### AGATAMI, LỤC MIÊN, AZURE PEPPER and KEEPSAKE & JOY — 216/242

- B2-34 offers Japanese pantry bottles, cartons and boxed food; B2-35 has separate jade/cream herb tins and small bags. B2-38 keeps its Thai noodle dining layout, with updated service panels, table seasoning and matching wordmarks on the divided entry curtain, host desk and kitchen display. L4-17 keeps the shallow original cabinets and public circulation, with matching gift stationery and original package silhouettes. See the tenant crosswalk for the source-to-game distinctions.
- Strict TypeScript check and 59 focused tests across six suites passed. The original 858-operation map, site, floor heights, entrances, corridors and L4 garden were not edited. This is a tenant finish and branding pass, not whole-mall walk-through acceptance.
- The 960 × 540 original normal-layer in-game stills check the tenant-owned exterior and visible interior surfaces; they use separate fixed diagnostic positions, not continuous gameplay. B2-38's rear camera angle was obscured, so its storefront view was used to check the curtain, host desk and visible kitchen signage instead.
- Diagnostic build SHA-256: `79cfa745b6c4ad9b0da88e0044fa3f690fa6b776ae40a626bc8a6b9cf25aa9ff`.

### DANH PHÚ WATCH, KATIE VANE, MAXELLE STUDIO and CHERVA LINKS — 220/242

- L2-09 now uses dark blue cabinetry, pale watch cushions and distinct dial faces; L2-10 has separate structured handbags with a coordinated brand plaque. L2-19 uses crimson accent surfaces and tailored pieces, while L2-21 has burgundy golf merchandising and folded sportswear. The four fictional treatments reference independently documented same-mall stores, not exact lease codes.
- Strict TypeScript check and 58 focused tests across six suites passed. The tenant pass preserves the original 858 operations, store footprints, doors, public paths and furniture placement.
- Original 960 × 540 game stills use normal render layers and fixed viewpoints, not a player-controlled route or a performance benchmark.
- Diagnostic build entry SHA-256: `0e0753e24c994171d9bc9bebd3d6262860cc7212bd942bc22a08df45742b6b3f`.

### WAVE TIDE, STRIDE BALANCE, VALENCOURT and FREDEROW CLUB — 224/242

- L3-28 has its own swimming accessories and blue marks; L3-45 offers running shoes with mesh, seam and sole variation. L3-48 uses businesswear and neutral wood, and L3-49 uses tipped-collar polos and ivy trim. Updated fascia and owned casework share the corresponding original identities. Real branch evidence and the distinction from game bay numbers are in the crosswalk.
- Strict TypeScript and 58 targeted tests across six suites passed. This changes retail appearance only: the previously approved map, vertical circulation, geometry, routes and store layouts were not edited.
- Original 960 × 540 normal-layer snapshots from fixed positions; not continuous gameplay or a performance result.
- Diagnostic build entry SHA-256: `1a37170a02b854f04a1b6df713adaf2c83bca40fc84cfe5111387efcbbceba21`.

### GENT FIELD CLUB, ÉTÉ ROSELLE, MOSCATO EDIT and COPEN LOOM — 228/242

- GENT’s original apparel showroom and ÉTÉ’s tester counter retain their existing collision and L1 route. GENT now has original heritage clothing and matching gallery marks; ÉTÉ has rose-toned testers and consistent fascia, counter and backdrop marks. The older external ÉTÉ GLB was not installed. L2’s PHỐ and VOAN interpret two distinct fashion assortments in their existing units, with coordinated fascia and tenant-owned inside marks.
- 58 targeted tests across six suites and strict TypeScript passed. No approved map, structure, garden or public walking route was changed.
- Original 960 × 540 normal-layer captures use fixed positions; these review retail appearance only, not a continuous route or performance measurement.
- Diagnostic build entry SHA-256: `83fb23bed6415c59e5ad62e2e22244e35ce8b58175421b99d5f8f2220a28e1c1`.

### DELSARY, LACQUART, TINY SHELF and BASICS MOTION — 232/242

- The B1 luggage shop uses structured original hard cases, L2 LACQUART uses court footwear, L3 TINY SHELF stages original miniatures in the same two approved glass cabinets, and L4 BASICS MOTION has a specialist running display. LACROCS L2-17 and the lower-floor BASICS remain unchanged. The withdrawn VIÊN BI cabinet patch was not applied. No terrace or circulation work in this change.
- Strict TypeScript and 58 focused tests across six suites passed. The floor-plan edits are label-only, not alterations to the approved map, entrances, collision or public wayfinding.
- Original 960 × 540 stills show the game at normal render layers and fixed viewpoints; not a continuous route or hardware performance result.
- Diagnostic build entry SHA-256: `e0099da1f330021d1f74f24711b6e0c6cd95a35e7fe06e65cb6b3969cc58743f`.

### LỘC THỊNH, WORLD FACET, TERRA GEM and MỘT TEA ATELIER — 236/242

- The three L1 jewelry treatments use distinct original gold, dark faceted, and natural-stone palettes with their existing cabinet placements. Game locations are interpretations, not real lease codes. L5 MỘT interprets Hội An herbal-tea presentation in its existing stall, without asserting a Saigon Centre branch or adding the separate unreleased cup asset.
- Strict TypeScript and 58 targeted tests across six suites passed. Neither public circulation nor the approved 858-operation city map changed.
- Original 960 × 540 normal-layer stills check the brand marks and fit-out at fixed positions, not continuous gameplay.
- Diagnostic build entry SHA-256: `dc71c75c4da2dfc971cd1468bfc2e5b75ae6748de5a05fa8188b04bd342f49bb`.

### FUKUVER TEA, BẾP NHÀ QUÊ, MÂY MISONG and OASIS BOTANICS — 240/242

- B2’s tea and seated home-cooking concessions now have original stock, menu presentation and coordinated signs suited to their distinct programmes. B1 MÂY MISONG and L1 OASIS BOTANICS keep their existing salon fixtures, with different product families, material palettes and consistent owned display signs. Public artwork remains untouched; neighboring brands and floor plans are not reassigned.
- Strict TypeScript and 58 related tests across six suites passed. This updates retail visual surfaces and signs, not approved circulation, geometry, indoor routes or collision.
- Original 960 × 540 normal-layer captures are fixed diagnostic viewpoints, not a player walkthrough or performance benchmark.
- Diagnostic build entry SHA-256: `30185b4099aaa1694d17dd909d301f33183169aeb8e755c2a13e654a9b9dc9f6`.

### FLEXSTRIDE LAB and SUPERSIDE SPORT — 242/242 modeled retail units

- L3-27 FLEXSTRIDE LAB uses original sports-support packaging and accessories; L3-46 SUPERSIDE SPORT retains its broader sport assortment, with original equipment and apparel presentation. Both use matching customer-facing marks on the tenant-owned fascia, counters and interior displays, with public campaign surfaces unchanged.
- The tracked 242 retail units have identities across B2 (38), B1 (35), L1 (39), L2 (47), L3 (46), L4 (13) and L5 (24). This is the identity inventory plus scoped visual checks, not a claim that every object, full-mall traversal or visual line item has been finally accepted.
- Strict TypeScript and 59 related tests across seven suites passed, including the original 858-operation map check. Physical layout, public paths, escalators and the L4 garden are unchanged by this pass. Two 960 × 540 original normal-layer tenant images use fixed diagnostic viewpoints, not a gameplay recording or performance benchmark.
- Diagnostic build entry SHA-256: `84b875e63953dbe1a47b547d5bedd7361fc40ecfac42699df69fb9b459fa1d18`.

### Latest Lê Lợi to L1 walk, checked on the complete 242-identity build

- On game commit `ab8c910d00386dc1df37dc78229eee44beb2ef7c`, one keyboard-and-mouse route ran from the Lê Lợi sidewalk to L1 cosmetics and the GENT FIELD CLUB window, without resetting the player position after the start. Independent trace validation: 594 consecutive frames, 29.70 seconds of game time, 122.13 m across the full walk.
- The automatic door reached the open threshold at frame 97, the player crossed into L1 at 116, and the leaves closed at 139. Three original 960 × 540 PNGs were captured at frames 46, 349 and 580; the delivered silent H.264 video uses the same 594 frames at 20 fps, without cuts or interpolation.
- This confirms the stated L1 route and door cycle, not an all-floor playback, new intentional collision-pressure test, or performance benchmark.
