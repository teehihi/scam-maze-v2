# Saigon Centre survey and integration

## Coordinate frame

One game unit represents a metre. X increases from Lê Lợi towards Huỳnh Thúc Kháng. Z increases from Nam Kỳ Khởi Nghĩa towards Pasteur. These are the names in the supplied delta, including its three explicit label edits. Keep the underlying network IDs.

| Boundary ID | Centreline | Inner limit |
| --- | ---: | ---: |
| road:st-x-400 | x 399.804531 | 413.400000 |
| road:st-z--87 | z −87.299740 | −80.799740 |
| road:st-x-560 | x 559.811464 | 547.361464 |
| road:hem-h-458-22-44 | z 21.871229 | 18.050792 |

Intersecting the four extended centrelines gives 17,468.11 m². Subtracting the union of intersecting road, sidewalk and mouth geometry leaves a single four-sided 13,242.16 m² polygon. The long Lê Lợi edge includes the original sidewalk sections 1379, 1385 and 1391. Relying on the regenerated sidewalk alone would remove 1.14547 m of public pavement. The remaining st-x-452 surface ends at z −92.34114, its sidewalk at −92.12114. Both stay in place.

## Data flow

The base generator still runs with its original reservations. Adding a new reservation before replay could renumber the procedural lots. The compiled delta updates the generated parcels and streets, native scene owners handle their own changes, and pavement comes from the editor's effective polygons. The post-edit layout owns the walk grid and road index. Filter old furniture and points by their roots inside the measured boundary. The private editor gets the same data through an in-memory export in the absence of a saved draft.

The input has schema 1, base `saigon-v2:b82b556e5ea25391`, 518 updates, 217 deletions and 123 additions. It changes 454 generated or authored building footprints, removes 146 buildings and adds 13. The 2,428 pavement patches include derived sidewalks. Keep the 128 inherited overlap warnings visible for review. No automatic corrections outside the site.

## Reference areas

Plantec lists 11,084 m² of site and a 7,900 m² extension footprint. The operator's opening release describes 55,500 m² of retail floors across the podium, split between 15,000 m² of department store and 40,500 m² of speciality retail. These numbers have different boundaries. The actual combined podium footprint, public circulation and back-of-house split require separate measurement. Never scale a footprint to the total retail area.

## Period

The architectural target is the atrium before March 2026. Current visitor plan geometry establishes spatial neighbours and suggests dimensions. It cannot establish historical tenants, decoration or exact construction heights. Verify openings and shop types against earlier imagery. Use fictional brands in the game.

## Fitted section

The local datum is world (509.5, −33). Calibrate each map to the common escalators and lift lobbies. The diagonally cut Lê Lợi edge leaves a forecourt on the rectangular game site. Z dimensions are about 83% of their survey projection. The basements are cropped at the service side. Heights are working estimates from doors, riser pitch and floor-to-floor overlap. The site has not been resurveyed with laser measurements.

| Floor | Finish elevation, m | Slab outline, m² | After voids, m² | Main use |
| --- | ---: | ---: | ---: | --- |
| B2 | −9.08 | 8,641 | 8,612 | Market, counters and dining |
| B1 | −4.28 | 8,641 | 8,524 | Beauty, accessories and footwear |
| L1 | 0.72 | 7,828 | 7,707 | Luxury frontage and perfume hall |
| L2 | 6.52 | 8,604 | 8,024 | Fashion and timepieces |
| L3 | 11.72 | 8,604 | 8,024 | Sport, home and children |
| L4 | 16.92 | 7,334 | 6,799 | Flagship, garden, books and electronics |
| L5 | 22.12 | 6,618 | 6,083 | Restaurants |

The reconstructed ground footprint is 7,827.70 m². The upper podium projects over the drop-off. The sum of outlines is 56,270.59 m², or 53,772.51 m² after permanent openings. This last figure still includes cores, service space, partitions, circulation and the garden. It is not a lettable area. It falls below the operator's opening-era retail figure even before those deductions. A larger real site would be needed to match the full uncompressed plans. Preserve the four approved streets.

The sloped side of the four upper slab cuts is a shared edge. The light well stops on L1 as shown by the plan layers. Four sets of paired powered stairs connect B2–B1 in the market, B2–L5 in the department wing, L1–L3 in the west gallery and B1–L5 along the atrium. The L4 department connection inside the anchor is inferred. The two Zone A and B cars share the game's passenger lift state machine and floor selector. Horizontal steps at both ends transition into a constant-speed incline. Travel in the controller is measured along that path. Moving equipment and its thresholds are excluded from stable save poses.

## Live envelope and streaming

`mount.ts` keeps a single skyline mesh when distant. At 186 m the existing browser queue starts constructing the podium and plates in slices. A direct indoor arrival builds the envelope and the current floor before play. Passing 235 m cancels unfinished work and disposes the high-detail materials, geometry, instance buffers and two shared textures. The thresholds give the stream hysteresis. The renderer retains an open line of sight through the upper galleries and the public stair banks.

The enclosed pass temporarily selects layer 27 and restores the previous camera mask in a finally block. Street-facing spaces and the garden retain the normal outdoor pass. This avoids submitting remote districts visible through the cut ground when below street level. The regular world streamer, vehicle simulation, player controller, saves and atmospheric state stay active. Camera masks do not act as collision geometry.

The new materials use a shared grain tile, a lettering and illustrated poster sheet drawn at runtime, finish parameters in vertex attributes, and the city's sun, cloud, rain and night inputs. The fixture and skylight responses are approximations. Physical illuminance and measured BRDF data are unavailable.

### L1 daylight and reflections

The Lê Lợi forecourt and front windows share the exterior daylight model. The HUD uses the edited curb and oblique wall to distinguish the public sidewalk, the approach and L1. The original parcel and collision queries are unchanged.

While L1 is resident, `hallLighting.ts` samples the oriented wall, column and furniture footprints into one 768 × 576 RGBA8 texture. It supplies contact, window spill, colour temperature and tall-object occlusion to the L1 shader. The L1 marble also uses a mirrored view of the opaque low-detail batches. The pass shares geometry, omits glass, stock instances and the city, and reuses the last projection for small camera changes. Its mipmapped target is 320 × 180 on the compact path and 512 × 288 otherwise. The shared field, target and mirror references are released with the L1 detail tier. This approximation can miss a moving object or a newly exposed edge of a display.

## Fit-out drawings

The plans are measured in local deck coordinates and indexed by fictional storefront. Select an SVG to inspect labels, thresholds, cases, circulation and lift positions. The 268 public zones include concessions, department-store sections, counters, reception and public conveniences. The count does not measure actual tenants.

| Drawing | Zones | Reading of the public plan |
| --- | ---: | --- |
| [B2](plans/B2.svg) | 41 | Supermarket and café on the north side, angled kitchen street, covered seating, southern tea and noodle counters |
| [B1](plans/B1.svg) | 37 | Central service block, accessories, bags and shoes, eyewear facing the cross aisle |
| [L1](plans/L1.svg) | 42 | Diagonal luxury frontage, perfume and jewel islands, gallery and Pasteur entry |
| [L2](plans/L2.svg) | 50 | Fashion streets, timepieces, golf and a walk along the south gallery |
| [L3](plans/L3.svg) | 49 | Sporting goods, denim, home, bedding, children and toys |
| [L4](plans/L4.svg) | 23 | Open apparel hall with three portals, tea, books, audio, technology and a garden |
| [L5](plans/L5.svg) | 26 | Restaurant promenade, perimeter kitchens, food and dessert islands and long gallery counter |

The later visitor maps supply broad programme and circulation. The older walkthroughs guide store families and materials. Precise leases, millwork, queue clearances, service doors, adjusted concessions around the B1 stair and the route through the L4 anchor are interpretations. The west escalator, public lifts and oblique side of the void take precedence over straight rectangular rooms. The plan reserves L1 beneath the light well for the installation.

Floor records in `programme.ts` and `fit.ts` determine walls and doors, clear widths, shelf centres and static collision. Rebuild with `SCAMMAZE_CENTRE_WRITE=1 pnpm --filter @scammaze/game exec vitest run src/features/citymap/saigonCentre/drawings.test.ts`. In the default mode the committed drawings must agree byte for byte.

## Shop construction

The sector grid is 17 × 15 m. Fronts and furnishings are assigned to the cell carrying their centres. Visibility uses distance to oriented segments and furniture edges. A separate low detail band along the atrium stays with the corresponding slab. The occupied floor receives coarse physical joinery. The world frame queue then promotes nearby sectors and instantiates the items on shelves in those sectors. A shop can cross several cells. Navigability is independent of hydration and uses an index of rotated footprints in 4 m cells.

Stock variants, mannequins, rail assemblies and their components are authored in metres. Shared geometry is released when the last instanced sector using that design is retired. Opaque, transparent and shadow batches share a shader family with packed material traits, vertex pigment and signed-byte normals. The layout is a reconstruction, and the commercial identities and products are fictional.

The street niches in `arcade.ts` live between the Lê Lợi glazing and the existing lease backs. The lobby displays occupy existing shelf positions. The beauty islands use `cosmetics.ts` for their profiles, trays and instanced tester sets. The GENT wall units use `windowDisplay.ts` and `collection.ts` to keep the plinths, poses and garment colours aligned as detail streams in. The beauty illustration shares unused space on the lettering sheet. No change to a floor drawing is needed to replace a display within its footprint.
