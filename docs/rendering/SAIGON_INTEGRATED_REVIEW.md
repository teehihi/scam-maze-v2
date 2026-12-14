# Saigon integrated review build

This checkpoint combines the local Chapter 1/Sông Xanh fixes with the surveyed road
pass. The branch is private/local; no GitHub branch or main merge is necessary. The
pre-road checkpoint is `ab0febe`; shared base is `951bf5d`.

## Road-first changes

- Preserve the traveled Lý Thái Tổ alignment. Prevent the generated avenue from
  drawing a second carriageway through the old eastern shop frontage.
- Open the measured Trần Hưng Đạo connection to Hải Triều and cap the old dead branch.
- Set two background buildings back from Bùi Thị Xuân. Building visuals and collision
  move together; no road is narrowed to fit them.
- Retire blocked spans of Nguyễn Du and Tôn Thất Tùng and ten generated alley spans
  (including both segments of Hẻm 176). Only keep usable pieces with an unaffected
  public-road connection. Planned dead ends get pavement caps. Do not cut authored
  routes, bridges or the Bus 06 itinerary.
- Check street fixtures against rendered surfaces, protected parcels, crossings and
  other fixture footprints. Protected designs remain custom.
- Keep the 3/2 storefront improvements and distance treatment from the earlier
  checkpoint. This is not a full asset replacement or a redesign of every house.

## Reproduce the checks

From the repository root (dependencies installed):

```sh
cd apps/game
SCAMMAZE_CITY_AUDIT_JSON=/tmp/scammaze-city-audit.json pnpm exec vitest run --maxWorkers=2 cityThdLink cityBlockedRoadSpans
pnpm exec vitest run --maxWorkers=2 citySurface cityRoadNetwork cityUrbanAudit cityRoadFurnitureClearance cityLttFrontage cityTraffic cityRetailFrontage cityDistantFacades cityResidenceStreaming cityResidenceLiftSelector saigonRenderBudget
pnpm exec tsc -b --noEmit --incremental false
pnpm exec vite build
```

The map test assembles native street/district footprint geometry with generated Saigon
and measures the combined generated-road surface. It reported 43,578 sampled points,
0 blocked and 0 unexpectedly missing; the checked extended vehicle network has 172
directed edges in one component, with no hard network-audit errors. This is a geometric
test, not a playthrough. The broader audit still labels 287 review items (220 approaches
near crosswalks, 37 reserved-vs-authored footprints and 30 unresolved street ends).
These are review candidates, not certified obstructions or completed fixes. The
`SCAMMAZE_CITY_AUDIT_JSON` opt-in exports those points and the underlying polygons.

## Rendering

Keep WebGL. Auto/medium/high on capable hardware preserve the normal path and quality.
Explicit low/recognized software or tightly constrained devices use a capped
compatibility path that avoids compiling and drawing the complete hidden city at
startup. The city keeps the existing worker, frame-budgeted asset work and cached
resources. The road compositor rejects polygon cuts that cannot touch the current tile;
that makes layout construction cheaper, not steady-state rendering faster.

Use `docs/performance/MAIN_FLOW_VERIFICATION.md` for actual New Game and Continue,
`docs/performance/SAIGON_DEVICE_TIERS.md` for the loading, streaming, and steady-state suites.
Keep renderer, device, resolution, and quality fixed when comparing revisions. The
cloud software browser has not verified stable full-world traversal or hardware FPS.

## Sharing the exterior with another building

The city, Chapter 1 and streamed storefronts share one `OpenWorldEngine`. In an
extension such as the mall, keep the current renderer, camera, environment and
game clock. Read `engine.atmosphere.state` for the current solar elevation,
cloud cover, rain, wind, wetness, film and puddles. The story derives the
calendar and weather from the gameplay clock. The inspection controls on
`/saigon?debug=1` belong to the standalone city route.

- For masonry, use `createWorldFacadePBR` or apply `injectTropicalWeathering`
  to a standard material before adding local shader hooks. Preserve the previous
  compile callback and cache key when composing patches. Base colour and
  emissive photographs are sRGB. Normal, roughness, visibility and light data
  stay linear. Keep the final display conversion in the owning renderer.
- Mark exterior pavements with `material.userData.saigonGround` before
  `collectNativeRainCovers` runs. For a fixed horizontal roof on a native root,
  call `retainRainRoof(mesh)` after local placement and before batching. The
  surviving parent provides the world transform. Split an atrium into real
  roof strips so rain and direct sunlight can still reach the opening.
- Register late shade footprints with `streetLighting.addFixtures` after the
  corresponding asset has mounted. Supply the initial district roofs to
  `atmosphere.setCityRainCovers` together. For a permanent addition that
  loads later, call `atmosphere.addCityRainCovers` once, as the market
  umbrella path in `mountSaigonCity` does. This preserves the other districts'
  roofs and leaves openings clear on failure. Replace the complete list on
  teardown. Keep gameplay collision and visual resource ownership separate.
- Prefer existing environment reflections. The canal, pool and street use the
  per-renderer guard in `saigonPlanarPass`. Their targets are local, allocated
  on demand and excluded from ordinary texture warmup. Release owned GPU data
  on teardown and cancel asynchronous work when the owner leaves.
- Inspect `window.__saigonEngine.getEnvironment()` in debug mode. A settled
  exterior main frame should show an inactive planar pass, a stable target
  count and no new failed passes. See [the environment record](../performance/LIVING_SAIGON.md)
  for calibration, bake commands and verification limits.
