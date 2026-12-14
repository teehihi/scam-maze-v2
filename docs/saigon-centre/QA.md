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
