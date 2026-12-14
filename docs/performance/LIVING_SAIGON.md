# Living Saigon

The owner selected `main`. Work now lives on `feat/saigon-environment-main` at base `8cf2b8c7c67115a3d9dabc6fbdc82c290c91b261` (#25). The earlier branch `feat/saigon-environment-overhaul` remains at `026ea18` based on `fbc99a9` (#24). Only the current branch includes the new rice vendor.

## Integration record

- `9f7ec95` and `5841552` connect solar direction, humidity, wind, cloud and rain history to the world and Chapter 1 exterior. Story time starts on reference day 258 with seed 7054. The same clock and previous showers reconstruct moisture on restore without new save fields.
- `bdbc8fc` and `e1caa79` isolate planar rendering, retain roof bounds across batching and place splashes at terrain height. Diagnostics on `/saigon?debug=1&hud=0&quality=low&hour=16.3&day=260&seed=7054&weather=auto&checkpoint=long-q9-crosswalk` expose the current environment, passes, buffers and resource counts via `window.__saigonEngine.getEnvironment()`.
- A first comparison at 800 × 450 exposed uniform boarding-house tiles and dim road markings. A second night drive exercised the bounded lamp and vehicle lists at Lý Thái Tổ, the market, the commercial crossing and the entrance to the house. These exploratory images use Chromium and Mesa llvmpipe. The test environment has no hardware GPU.
- Clean #24 reported 4,078 passes, 2 skips and 15 failures in 9 files. The 135 focused integration tests, typecheck and production build passed on the last #24 development revision.
- `bba1f0d` and `4720234` add vehicle lighting, courtyard surfaces, sheltered rain sound and shared exterior exposure. New Game from empty storage on the #24 revision crossed the door, staircase and gate. After a return to menu and reload, Continue showed the same pavement and objective at 17:26, with a live call and working controls.
- The initial #24 run uses 32 warmup frames and 120 intervals per location. Median frame times at 800 × 450 in Chrome's software compatibility mode were 471 ms on the commercial street, 1,586 ms in the alley, 308 ms at Bình Tây, 838 ms on the boulevard, 219 ms at the canal, 401 ms at the pool, 537 ms in rain and 2,050 ms at night. These are software measurements only.
- `2c2d7d7` uses the existing three PMREMs and one lazily allocated CubeUV target in twilight. Nine clock samples on the #24 revision triggered six blend draws. World projection removed the damp stripe from upper floors and the stretched tile pattern from stair risers. Next checks cover #25 integration, market floor hydration, traffic shadows, footage and controlled comparisons.
- `f2a314a` follows the moving vendor roof. `e7ec9ba` preserves the hall and courtyard floor maps through draft hydration. The 182 focused tests, typecheck and full production build passed at this point. Clean `8cf2b8c` recorded 4,088 passes, 15 failures and 2 skips in the full suite, including seven rice service expectations.
- `1121c67` addresses the alley's second opaque pass. The render list traced it to six PCX covers. Thin panes use view-dependent alpha. The Cub's shared transmission atlas had a red median of 1/255 even on the tyres and seat. The lamp meshes remain independent. GPU cost and the final visual comparison are still pending.

## Reference notes

The bundled project assets are the directly inspected sources. The daylight sky photograph provides the clear-sky colour range. The Q10 shophouse atlas shows differently weathered bays. The slab map contains four courses in each direction, the stucco image shows ground damp and vertical staining, and the matching tin normal map resolves the rib direction. The project rain bed is a 48 kHz stereo recording lasting 69.888 seconds and the wet walking clip is a 44.1 kHz mono recording lasting 7.079 seconds. The runtime uses those originals.

The host denied access to the WMO station page, walking footage and Filament documentation. The monthly profile is explicitly an art estimate. No numerical fit to a station, study or video is claimed. The sun uses the NOAA fractional-year approximation at 10.8° N, 106.7° E, UTC+7, east along +X and north along −Z.
