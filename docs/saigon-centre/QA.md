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
