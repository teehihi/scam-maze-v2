# Saigon local people and Bình Tây workers

These are presentation assets added to approved SCAMMAZE v2, independent of story targets, recorded voice, the bus schedule, room state and traffic. They stream into already authored spaces; they do not start a quest or add pedestrian colliders.

| Game placement | Source | Motion |
|---|---|---|
| Bình Tây northwest wet bay | Previously reviewed floral sorter and striped, booted weigher from the project's market-vendor HY3D models | Rigged, upper-body work while planted at the bench; verified inverse-kinematics and planted feet in both the annex and hall transforms |
| Archived, not spawned | Nine low-poly characters from the SCAMMAZE Saigon people pack | Kept as source assets only. Their silhouettes did not fit the textured cast. |
| Bình Tây cargo bike | Existing HY3D delivery courier | Skinned phone call and short foot-planted walk, separately gated by available paving |
| Bình Tây south hall | Existing HY3D noodle cook | Standing service pose, not rigged |

The original ten-person pack included a coffee seller. That model was deliberately excluded at the owner's direction. The earlier teal weigher was superseded in the same role by the reviewed striped, booted model, not made into a second character working the same scale. The generic prototype pair remains available only in the separate developer review.

The core hall uses a small seafood work bay inside the existing northwest interior and retains its access lanes, receipt marker, old walls and bus route. It does not activate the overlapping annex preview in normal play. The reviewed animated tub and vendor kit meshes are reused. Existing hall shoppers can still walk on either side of the new stand. Both workers receive existing scene lighting plus a soft sheltered contact shadow. The off-hours pose/IK update is suppressed.

The nine standing models preserve the input geometry and texture; flat opaque colors were consolidated to roughness-appropriate vertex-color batches. The clothing print stays textured. Each figure renders in at most five mesh draws, under the actor's short visibility budget; no geometry is requested at world boot. The two base HY3D assets were optimized from their textured originals with Meshopt, 1024px WebP textures and conservative simplification:

```sh
pnpm exec gltf-transform optimize input.glb output.glb --compress meshopt \
  --texture-compress webp --texture-size 1024 --simplify-ratio .32 --simplify-error .002
```

`saigonStreetPeopleWiring.test.ts` constructs the actual approved street and native district scene, verifies the two approved HY3D slots, and raycasts the authored floor heights. `saigonStreetPeople.test.ts` loads the actual binary geometry, checks mesh budgets and verifies foot and footprint fit. `choLon.furniture.test.ts` compares ordinary hall collision before and after the addition. `binhTayFloralRig.test.ts` evaluates both original skins and named joints against the hands' translated task targets. These automated checks are not a visual browser playtest.


## Delivery courier

The existing HY3D mesh, helmet, parcel, hand-held phone and 1024px textures stay together in one draw. The original had no bones or clips. This is an authored 13-joint skin for its specific pose, not the generic pedestrian phone gesture, motion capture or a downloaded walk. The left arm is carried with the parcel. The right sleeve and jacket were fused in the source, so some inner-elbow fabric stretch remains possible.

Two synchronized 18-second tracks play on the same armature: `CheckAndCall` and `PaceOnApron`. The latter travels 1.4 m and returns with separately planted pivot steps. Both are baked at 30 Hz with interpolated keys, with no per-frame IK in the game. The current path requires the primary pad, an uninterrupted sidewalk and an empty 1.24 × 2.60 m clearance envelope. A moved prop or missing pavement disables the walk without disabling the call. No collision proxy or mission dialogue is added. Playback pauses out of the near visibility budget.

To rebuild from the original optimized V2 file, from the repository root:

```sh
asset=apps/game/public/assets/saigon/local-people/hy3d-courier.glb
git show "001d54e:$asset" > /tmp/courier-source.glb
node apps/game/scripts/rig-market-courier.mjs /tmp/courier-source.glb "$asset"
pnpm --filter @scammaze/game exec vitest run --maxWorkers=1 saigonStreetPeople saigonRouteProps
```

Tests decode the real GLB and sample 540 poses for shoe contact, travel, bounded geometry and return to the original pad. They track the actual phone vertices through lifting and lowering and raycast the approved market pavement along the walk. A separate isolated Chromium check with the actual loader, street-person update loop and delivery bike verified the transitions visually, not full gameplay or player avoidance.
