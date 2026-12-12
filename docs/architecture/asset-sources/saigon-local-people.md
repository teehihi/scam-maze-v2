# Saigon local people and Bình Tây workers

These are presentation assets added to approved SCAMMAZE v2, independent of story targets, recorded voice, the bus schedule, room state and traffic. They stream into already authored spaces; they do not start a quest or add pedestrian colliders.

| Game placement | Source | Motion |
|---|---|---|
| Bình Tây northwest wet bay | Previously reviewed floral sorter and striped, booted weigher from the project's market-vendor HY3D models | Rigged, upper-body work while planted at the bench; verified inverse-kinematics and planted feet in both the annex and hall transforms |
| Bình Tây approach, hall, Ba Tháng Hai and Bitexco | Nine eligible characters from the owner-reviewed SCAMMAZE Saigon people pack | Original standing/task poses, not assigned to walking routes |
| Bình Tây cargo bike and south hall | Existing HY3D delivery courier and noodle cook | Frozen in natural checking/serving poses; no synthetic gait |

The original ten-person pack included a coffee seller. That model was deliberately excluded at the owner's direction. The earlier teal weigher was superseded in the same role by the reviewed striped, booted model, not made into a second character working the same scale. The generic prototype pair remains available only in the separate developer review.

The core hall uses a small seafood work bay inside the existing northwest interior and retains its access lanes, receipt marker, old walls and bus route. It does not activate the overlapping annex preview in normal play. The reviewed animated tub and vendor kit meshes are reused. Existing hall shoppers can still walk on either side of the new stand. Both workers receive existing scene lighting plus a soft sheltered contact shadow. The off-hours pose/IK update is suppressed.

The nine standing models preserve the input geometry and texture; flat opaque colors were consolidated to roughness-appropriate vertex-color batches. The clothing print stays textured. Each figure renders in at most five mesh draws, under the actor's short visibility budget; no geometry is requested at world boot. The two static HY3D assets were optimized from their textured originals with Meshopt, 1024px WebP textures and conservative simplification:

```sh
pnpm exec gltf-transform optimize input.glb output.glb --compress meshopt \
  --texture-compress webp --texture-size 1024 --simplify-ratio .32 --simplify-error .002
```

`saigonStreetPeopleWiring.test.ts` constructs the actual approved street and native district scene, verifies all 11 slots, and raycasts the authored floor heights. `saigonStreetPeople.test.ts` loads the actual binary geometry, checks mesh budgets and verifies foot and footprint fit. `choLon.furniture.test.ts` compares ordinary hall collision before and after the addition. `binhTayFloralRig.test.ts` evaluates both original skins and named joints against the hands' translated task targets. These automated checks are not a visual browser playtest.
