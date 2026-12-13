# Bình Tây: market standardization

Scope: dedicated V2 worktree only; no automatic merge or deployment. Preserve the approved map footprint, courts, streets and entrances.

## Current implementation

- The two roofed stall rows now have stable booth IDs and staggered opening/closing phases derived from the existing game clock. Their rolling shutters update collision and yield when the player occupies the booth or its threshold. This slice does not create a visible merchant for each ID yet.
- Rain shelter covers the original hall, approved annex roofs and steel canopy. Rain streaks, floor splashes and low mist all use the same roof bounds in world space. The open courts and street are intentionally excluded. This does not change the whole city's wetness or add new rain volumes to other buildings.
- Verified: TypeScript project check, Vite build, and 33 focused tests for coverage, shutter state, approved layout and furniture. Interactive weather, stall access, and save/load visual checks remain separate gates.

## Next checks

- Compare roofed aisle, eave and open court in live monsoon conditions. Verify clearly visible rain beyond cover.
- Match each stall ID to a distinct merchant model, stock category, foot path and closing pose. Cover outdoor pack-up and late entry/save restore.
- Inspect the meat counter asset, wet/dry material transitions and morning/night activity in the real game. Record frame pacing as well as pictures.

## Cross-map roof investigation

The three rain effects previously used different hardcoded interiors/canopies. Full game capture also exposed streaks high inside the sloping south hall, above the original eave-only cutoff. The roof test now follows the hip rise instead of cutting off at the eave.

A shared camera-local shelter field now takes real facade canopy spans emitted by the procedural city meshes, selected native storefront and entrance canopy geometry, and both Bus 06 shelter footprints. It refreshes only as the camera moves between 8 m cells; the 16 KiB mask is sampled by the three existing passes and does not add draw passes. It does not guess from solid collision bounds. This covers multiple areas rather than every imported building: untagged GLBs and independently authored roofs still need shelter metadata. Existing global surface wetness is not part of this particle fix.

Verification checkpoint: 40 focused tests and the Vite production build passed for the cross-map change. A matched monsoon aisle view in the running /saigon build shows the old streaks below the ridge and none at that camera position after the pitch fix. The frame drew all three rain passes with the shared city shelter enabled and no shader errors. The open-court browser run exited before capturing; preserve this distinction rather than marking outside-weather visual QA complete. No FPS comparison was taken from these screenshot runs.

## Textured inventory and people pass

- Reused the owner-selected meat GLB in two fresh bays, leaving the original fallback on asset failure. Reused the repository's textured grocery shelves, worn cartons and burlap sacks in the two roofed rows. Fixtures are fitted against the original market aisle, and the deeper real shelves register their installed dimensions rather than pushing into the public walkway. Source credits in the existing market asset manifest remain applicable.
- The E07 proof used the existing bánh mì merchant and was rejected. Removed the duplicate after review. Keep that model at its own bánh mì counter; E07 remains unstaffed until a distinct role-appropriate model/animation set is approved. The original fish workers keep their single production location. Do not count scheduled placeholder IDs as staffed stalls.
- Market-specific test runs passed (40 before subsequent stock fit tuning, 37 focused after); clean V2 worktree only. Do not substitute Blender stills for playable verification.

## E07 replacement character reference

The E07 bánh mứt merchant is an original fictional character. [Znews market photo reportage](https://znews.vn/ben-trong-thu-phu-mut-tet-cua-tphcm-post1457570.html) and [Tiền Phong's interviews and photos of stall owners](https://hoahoctro.tienphong.vn/tieu-thuong-cho-banh-keo-khoc-nghen-vi-het-thoi-thu-200-trieu-dongngay-tet-post1603700.tpo) reference ordinary work clothing, counter scale, checking stock and packing orders. Do not copy a photographed person's appearance or distribute the newspaper photos. Submit only the separately generated fictional turnaround as 3D input.

The Roles geometry input uses consistent front and back full-body A-poses, muted short-sleeve polo/cloth apron and practical trousers, with both arms and feet separately visible. No existing actor skeleton or character asset is reused. The roles pipeline still needs texture, bone binding, and a review of feet/hands before a model is admitted to gameplay. Keep E07 empty until a distinct asset is ready.

HY3D checkpoint: the global Studio Roles workspace accepted the two authored views, used one free run, and shows the new gray E07 mesh as the newest asset. The cloud browser cannot create a WebGL context; the preview hangs on Loading and export/texture editing does not become usable there. No colored or rigged file was obtained and no actor was added. Resume with the same saved Roles asset (not a duplicate generation) on a WebGL-capable browser or after receiving its official export. The latest no-repeat branch passed TypeScript, Vite production build and 37 focused tests. In the actual /saigon build the E08 512 px textured shelf and products were submitted and captured. The game's meat GLB request returned 200 but the capture renderer exited before drawing it; this is not visual proof for that bay.

## E07 export recovery and rig review

The previous browser limitation was recovered long enough to export the exact saved HY3D geometry: 50,000 triangles, 25,002 source vertices. The native FBX carries no skin, animations, or textures. On that exact mesh, an independent Blender rig adds 20 bones and two loops: standing idle and checking counter stock. The compact 2.8 MB review GLB uses locally projected vertex color from the two original fictional character views; it is not a native HY3D texture export. The native texturing preview crashed before its result could be reviewed.

Verified the compressed GLB with the game's Three.js version and MeshoptDecoder: one skinned mesh, both clips, both feet stationary during 36 samples per loop, and both hands moving in the counter loop. Rendered front, back and counter poses in Blender. This is asset review, not an in-game inspection. Keep the slot empty in the playable build until the finish and pose are reviewed at the real counter. No market integration, push, merge or deployment.

## Approved E07 playable integration

The approved original model is now mounted only at the authored E07 stall in the expanded V2 south hall; it does not replace or duplicate the standing bánh mì vendor. The sign reads BÁNH · MỨT. Existing stall positions, fixtures and collisions are unchanged. The merchant checks stock and idles during trading, checks the counter during packing, and is no longer visible when the shutter starts closing. She has no arrival/departure walk or new dialogue in this change. The model uses shared district streaming, with a 22 m active animation radius and a sheltered foot contact shadow, without recasting the district-wide dynamic shadow pass.

Verification: production Vite build, TypeScript and 109 focused market/streaming tests passed. The actual `/saigon` game (focused low-graphics capture) loaded the GLB with HTTP 200 and drew its skinned mesh behind the counter with the shutter open. Observed idle and stock states, then changed the game clock to 22:00: the shutter fully closed and the merchant emitted no draw. Returning to 09:00 opened the shutter and restored the one visible merchant. No browser page errors. Frame timing was not measured. No GPU benchmark, main merge, push or deployment.

## Covered-hall cast expansion

The approved shutter layout has 24 bays: 17 trading counters (E01–E10 and D08–D14) and seven warehouse/backstock bays (D01–D07). There is exactly one independent rigged NPC asset for each trading counter. The existing E07, story fish and bakery casts are not copied or replaced. The seven stores do not spawn fake merchants. Each booth selects its own model via the roster, has a sales-role sign, and offsets the idle/stock cycle; bodies are no longer visible when their shutter starts closing. The runtime loads only assets near the player, and the 16 new GLBs total about 3.7 MiB. No shared silhouettes, primitive body fallbacks, or new collision footprints.

The 16 new merchants use distinct HY3D geometry and two keyed motions each, and the approved E07 retains her existing pair. Targeted operating range is the two timed indoor trading rows. Arrival/departure walks, customer trade, and staffing every open-air counter are not part of this pass.

## Hands-on counter work and physical shutters

Trading/packing NPCs now use the existing distinct rigs to handle a small model appropriate to their category: housewares turn a glazed bowl, food merchants check a labeled jar and lid, and wholesalers read/follow an order book. The closest view applies clamped shoulder/elbow/wrist reach and a slight head glance; both feet stay planted, near active poses retain the 20 Hz budget, and each prop is one mesh. Warehouse bays still have no actor. These loops do not yet implement checkout, free walking or customer interaction.

The 34 moving shutters across the timed annex and older trading racks now use constant 71 mm ribs, fixed metal rails and a rigid bottom rail, pull and lock that actually travel. The curtain feeds behind the fixed hood instead of being scaled vertically. The older static shutter models remain on storage bays. Timing stays staggered and collision respects the same door bounds and inside-player exit check. Some authored sample tables and staged goods remain outside the door line; this pass does not rearrange or clear those exterior fixtures.
