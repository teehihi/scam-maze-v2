# Saigon Centre production log

Work in progress on `teehihi/scam-maze-v2`, branch `feat/v2-saigon-centre-reconstruction`. No deployment or merge. The owner's 13 December 2026 instruction extends the old one-street MVP scope and explicitly requests these handoff documents. Chapter progression and the original competition repository are out of scope.

## 13 December 2026 — import and baseline

- Checked out main at `fbc99a94cdda1156252861261834654ec89c2810`. Merge `8596e43f0c6aa224c1eef56e40edc27d03b46e88` of #21 is an ancestor.
- Copied the input byte for byte before editing. Recreated the V2 snapshot and matched the base. The original editor added a native boulevard bin handle at (538, 118.97910039163503), derived from the positive curb of st-z-115. Reinstated it between the street trees and authored street signs so that the operation order survives a round trip.
- Compiled 858 edits into the game payload and reconstructed the exact export including order and numeric precision. Remaining conflicts are the original editor warnings, tracked separately from site clearance.
- Measured the main branch before adding any mall geometry. SwiftShader exhausted the browser process on the original development route. Testing compatibility-budget loading in the existing renderer.
- Acquired official design imagery, the opening release, seven public floor plan layers and frame samples from the walks. See REFERENCES.md for dates and limitations.

Neither reproduction quality nor gameplay acceptance has been signed off.

## 13 December 2026 — spatial plan, network and motion

- Found that the lane solver skipped the edited three-point exterior section of st-x-452. Added a two-point traffic chord within 0.35 m of the middle vertex and inside both end caps. The three control points remain intact in the editor and map geometry.
- Mounted protected plan and tower overlays in both editor views, filtered obsolete point handles in the parcel and added the podium to the shared map tiles. Corrected a 3D focus that landed on the roof when selecting the new landmark.
- Fitted the slabs, five street portals, atrium, shafts and powered stairs. Shared lift behaviour with the residences. Motion tests run independently of WebGL. Rendering and first-person verification are separate work.
- Applied the compatibility-tier texture budget to character sources and large street material sets. Hardware visual comparison and whole-world retest are pending.

## 14 December 2026 — building section and recovery

- Reconstructed the indexed geometry toolkit, all seven plates, suspended ceilings, stepped tower outlines, column grid, atrium edge hardware and roof lantern. The A02 B1 ascent supports a link to the perfume hall alongside the atrium. The resulting 14 pairs provide 28 working directions in motion tests.
- The ceiling over the recessed L1 drop-off follows the L2 slab, avoiding an invalid triangulation across the east end of the void. Area tests measure the actual triangle buffers and sample each opening.
- This checkpoint stores the geometry before attaching it to the renderer. The complete retail fit-out, lighting, gameplay route and visual comparison remain in production.

## Live gallery and envelopes

- Reconstructed the three tower volumes, glass entrance cube, patterned corner, blade screens, canopies and five moving door sets. Used original signage and commercial artwork.
- Installed the staggered mirror fins, hanging advertisements, butterflies and a roof lantern. Added full-length travelling stairs with synchronized marker strips, two moving passenger cabins, doors and displays.
- Linked the shell, fitted floor stream, camera visibility, rain covers, diagnostics and disposal to the active city. The floor-plate checkpoint is `24720447831abccd25835623d145dd8709457391`.
- Open issues at this pass include exposed floor plates, incomplete enclosure of service areas, flat indirect light, limited local reflections, missing tenants, garden, visitors and audio. Visual acceptance and continuous route verification are open.

## Tenancy and access

- Added seven distinct plans with local axes, service blocks and openings. See the [drawing index](ARCHITECTURE.md#fit-out-drawings).
- Checked the reachability of 268 public zones with shop fixtures and door panels included. Rendering and live-world collision activation follow together.
- Confirmed hands-off ascent in a second /saigon run. Recheck gameplay when the interior kit and visitors are present.

## First trading floors

- Connected the seven shop plans to streamed partitions, counters and shop windows, including the side and rear display cases on the south side of the atrium. The static collision lookup uses the same placements.
- Installed cosmetics testing counters, timepieces, illuminated jewel cases, denim and children's clothing, shoes, mannequins, luggage, domestic goods, electronics, books and packaged goods. Entrances, hangers, fittings and merchandise are geometry. Commercial artwork comes from the original lettering sheet.
- The restaurant, food hall, washroom and public spaces still need their dedicated joinery and material passes. Recheck the occupied route in a new production build.

## Lê Lợi and L1

- Dressed the street windows and the existing lobby returns, added recessed lighting and a local reflection pass, and fitted the ÉTÉ testers and GENT window within their original footprints. The B1 wall trim now ends below the forecourt instead of appearing across the entrance. The stair geometry, thresholds and collision data did not move.
- Verified the occupied route in the production game, including an independent pass holding forward against both displays. See [the L1 checks](QA.md#lê-lợi-to-the-l1-displays). The public-floor plans and the 858-operation map remain unchanged.
- This is one route, not full-mall acceptance. More varied stock, shop interiors away from the route, visitor activity, hardware performance and the remaining floors still need review. The separate dining work is not included.

## 14 December 2026 — B2 service and seating

- Checked out the draft's dining commit `cbd3b3a619e23660327b84b7e4ccd8864f58cb04` in isolation. Its tree `2a67e9689c0f7dac93802e4b1d79ba231d1fa09e` matches the earlier local dining pass.
- Local code checkpoint `e059a92eeacf8eb0c59270cd4b7ae39a2a96c2ca` adds the BƠ pickup point, server, two waiting customers, five diners at LA MIE and ĐÁ, and one pedestrian in the lift aisle. The new cast uses existing city GLBs. No edits to L1 or L4 leases, external streets, map export or story.
- The A01 B2 sequence starting at 32m20s and A02 storyboard support the combination of service counters and nearby seating. The brands, order handling and exact cast positions are authored decisions. No customer identities or exact historic occupancy are inferred.
- See [the B2 service check](QA.md#b2-service-and-seating) for the measured route and limitations.
- Opaque wall visibility revision `625be9e` and LA MIE relief revision `8acfc6f45f4634872a8f6a5a64ca9cd17b11b781` were verified at four repeatable production camera positions.

## 14 December 2026 — accessories, apparel and watches

Local branch `local/saigon-b1-l2` follows `32a57f8` (the B2 service sequence) on draft #26's `cbd3b3a`. Dot coordinates any push. The approved L1 retail rooms, Chapter 1 and the 858-operation map are unchanged.

- `ada0c0d` adds the B1 optician, bag wall, beauty fixtures and shared drawing and lighting resources.
- `40a6794` places MÚI, SEN and DÁNG on L2 and adds the browser drivers for a gallery visit and a save cycle. A production build and 109 tests passed at this checkpoint.
- `98209d8` completes a second pass on B1 signs, the shoe halls, the opposing L2 textile displays and planters. One browser walk crossed B1, L1 and L2 by lift and moving stairs. The visual quality, rendering costs, uncovered shops, seven-floor travel and hardware performance still need review.

See [the route and measurements](QA.md#verified-gallery-walk).

## 14 December 2026 — L4 garden and shops

- `78cd960` aligns the old office block with the outdoor court, keeps the established L4 plate, moves the overhead band onto L5 and adds the working glass entrance and seven benches.
- The bookshop and tea pass adds a stock of 24 fictional covers, drink cards, slatted fascias, coloured book lettering, illuminated overhead tracks, filled service cases and two nested lights above the communal table. Retail detail follows the existing load and release queue.
- `36ef0e6` independently records the played-save repeat at MÚI on L2. Neither checkpoint changes the original 858-operation plan or the B2 crowd.
- The present outdoor run still submits the distant city behind the west hall. Optimise and verify the view before testing the whole route. The second counter treatment, planted shade, remaining tenancies and a continuous input walk are open.

## 14 December 2026 — recovered integration

The integration starts on `cbd3b3a`. The eleven historical local commit IDs in the transfer log identify the sources of the recovered content. The complete recovered tree and archive hash are in [the handoff](HANDOFF.md#integration-from-the-1556-recovery). The old dining patch was left separate. The imported work carries the B2 service cast and the B1–L2 gallery route forward.

The L4 drawing now follows the furnished tea lounge. The sheltered shopfront view and exposed court use different visibility checks. The court keeps its open centre and existing seats. Its timber finish uses the city weather and its shade follows the planted perimeter. This checkpoint covers the code, build, visibility and contact checks and initial visual comparison. See [QA](QA.md#terrace-recovery-and-walk) for the travel protocol. The two input walks and the L1 regression remain to be verified at this checkpoint. Broader mall acceptance and player-device timing remain open.

## 14 December 2026 — L3 sports threshold

The original L3 fittings and material work have been integrated with the training display, rail, footwear wall, window artwork and stock on both sides of the threshold at SÓNG. The entry podium replaced an existing rail within its collision footprint. The second pass separated reflective table surfaces and softened the contact layers.

See [the visual survey](REFERENCES.md#l3-sports-and-training) and [runtime evidence](QA.md#l3-sports-threshold). The exact tenant mapping, remaining leases and hardware performance are still subject to review.

## 14 December 2026 — L5 open kitchens and dining arcade

- Integrated the three reviewed L3 changes on top of `d633716`. The draft reached `8fd0ef8` with matching Git trees. Applied the L5 handoff once to that tree and verified its contents against the bundle before further development.
- Fitted the atrium restaurant, four market counters, noodle, charcoal, hot-pot, coffee and sushi service. Added Vietnamese menus, order and pickup positions, lit windows, customer seating, cooking stations, staff access, illustrated relief and a revised [L5 plan](plans/L5.svg).
- [QA](QA.md#l5-restaurant-fit-out--14-december-2026) records the separate clearance, dish, drawing and view checks. The full-building gameplay pass and floor-by-floor follow-up remain open at this checkpoint.

## Seven public approaches · December 14

Follow-up to the L5 fit-out on PR `287d6b7`. Reviewed the route from B2 to L5. The coffee wall at ĐÁ, B1 light boxes and NÂU, L1 information island with a directory, LES PAS on L2, TRÒN on L3, the NẾP portal displays on L4 and the L5 atrium now have distinct focal points. Shared changes cover the lift indexes, escalator destinations, entrance reflection and skylight. The lift and stair geometry used for movement, the L4 garden and the L1 windows are unchanged. The next checks are character placement in this layout and the complete walk.

## 15 December · Lê Lợi envelope

The active PR #26 writer for this pass is Something's Codex. Source checkpoint `ce4c636c29a1a5677fdd162b6095fe930564371d` follows `3de61f5c518f362132b7643b4b26426baa3177c6`. See [the matched entrance observations](QA.md#le-loi-entrance-comparison). No changes to the 858 map operations, level datums, tenant names, collision or L1 cosmetics. Lighting and glass beyond the entrance, physical GPU timing and a calibrated real camera remain open.

## 15 December · Lê Lợi glazing and granite

A second opaque sign casing had hidden the upper glazing. The illuminated nameboard stays on the outer lip, with a narrow carrier at the tie rods. One laminated skin models both interfaces. A single course grid follows the approach to Lê Lợi and the same shelter calculation now governs rain darkening, polish and reflections. See [the three optical pairs and limitations](QA.md#lê-lợi-canopy-and-paving--15-december-2026).

## 15 December · TSUKI and the L4 west gallery

Started from `b5dfbeb8587ba1696a098fd55b136b52289278f2`. Recovered the 23-file interior patch after a clean index check. Kept the approved storefronts and all plan data. Aligned the dining room stone, timber, raised seating and scale shadow, added three seated counter guests and connected the mall sound field to the existing effects mix. On L4 the visible spines now follow stepped page blocks under the track lighting. The tea room uses satin timber, upholstered seating, perimeter lighting and varied caddies. A walk exposed straws intersecting glass shelves and blank distant bookcases. The follow-up addresses those two defects.

See [the interior checks](QA.md#interior-walks-15-december). Both routes start on their own floor. Real camera calibration, a listening review and a continuous lift-to-sidewalk walk remain open.

## 15 December · Public washrooms

After `c8e60a64fd4102b14f87167dd207b19a84c3b74a`, fitted recessed stall fronts, illuminated vanity panels, stone returns and shared basins to the existing WC placements. The fitted return stops before the first stall. The privacy screens, collision index and routes are unchanged. [L1-13 check and recording limits](QA.md#public-washroom-turn).
