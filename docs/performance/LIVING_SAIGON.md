# Living Saigon

The owner selected `main` instead of PR 21. The comparison build is `fbc99a94cdda1156252861261834654ec89c2810`. Earlier exploratory views at `5ac9c4e` predate the Bình Tây layout refinements. Work stays on `feat/saigon-environment-overhaul`.

## Integration record

- `ed4f97d` and `5bfae1c` connect solar direction, humidity, wind, cloud and rain history to the world and Chapter 1 exterior. Story time starts on reference day 258 with seed 7054. The same clock and previous showers reconstruct moisture on restore without new save fields.
- `b8e7491` and `7a5d8a3` isolate planar rendering, retain roof bounds across batching and place splashes at terrain height. Diagnostics on `/saigon?debug=1&hud=0&quality=low&hour=16.3&day=260&seed=7054&weather=auto&checkpoint=long-q9-crosswalk` expose the current environment, passes, buffers and resource counts via `window.__saigonEngine.getEnvironment()`.
- A first comparison at 800 × 450 exposed uniform boarding-house tiles and dim road markings. A second night drive exercised the bounded lamp and vehicle lists at Lý Thái Tổ, the market, the commercial crossing and the entrance to the house. These exploratory images use Chromium and Mesa llvmpipe. The test environment has no hardware GPU.
- The clean main suite reports 4,078 passes, 2 skips and 15 failures in 9 files. The first 55 focused integration tests passed. Separate lamp and irradiation checks pass all 7 tests. TypeScript passes for this milestone.
- `b13dfac` and the courtyard pass add bounded vehicle lighting, a fitted gate canopy, corrugated roofing, marked asphalt, bank coping, sheltered rain sound and shared exterior exposure. All 130 focused tests and the workspace typecheck and build passed. A production New Game opened the room door at 17:04 using an empty browser profile. The first cold visit to the market still shows unfinished surfaces while models hydrate.
- The controlled main run uses 32 warmup frames and 120 intervals per location. Median frame times at 800 × 450 in Chrome's software compatibility mode were 471 ms on the commercial street, 1,586 ms in the alley, 308 ms at Bình Tây, 838 ms on the boulevard, 219 ms at the canal, 401 ms at the pool, 537 ms in rain and 2,050 ms at night. These are software measurements only.
- Next checks cover the outdoor checkpoint and Continue, twilight transitions, market finishes, street shadows, continuous footage, matched benchmarks and the final regression suite.

## Reference notes

The bundled project assets are the directly inspected sources. The daylight sky photograph provides the clear-sky colour range. The Q10 shophouse atlas shows differently weathered bays. The slab map contains four courses in each direction, the stucco image shows ground damp and vertical staining, and the matching tin normal map resolves the rib direction. The project rain bed is a 48 kHz stereo recording lasting 69.888 seconds and the wet walking clip is a 44.1 kHz mono recording lasting 7.079 seconds. The runtime uses those originals.

The host denied access to the WMO station page, walking footage and Filament documentation. The monthly profile is explicitly an art estimate. No numerical fit to a station, study or video is claimed. The sun uses the NOAA fractional-year approximation at 10.8° N, 106.7° E, UTC+7, east along +X and north along −Z.
