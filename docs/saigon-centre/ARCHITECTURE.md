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

## B1 and L2 lift gallery

The vertical route begins on B1 at the open side of ANN, follows the south-facing accessory fronts west to lift A, crosses L1 at the escalator and exits beside the north rail on L2. Shop numbers refer to the game's fitted plan. The original visitor plans establish the anchors and large corridors. Individual leases, names, shelf layouts and product styling are reconstructions.

| Deck | Addresses | Frontage and view |
| --- | --- | --- |
| B1 at −4.28 m | B1-27, 28, 29 | MẮT has a lightbox return to the lift, ANN has leather goods and KẺ has a trainer wall. Frontages face the aisle at local z = 3.32 m. |
| B1 | B1-30, 31 | MÀU and BỘT sit on opposite approaches to the stair, with face-to-face counters, cosmetics and mirrors. |
| L2 at 6.52 m | L2-49, 50, 51, 53 | SEN and DÁNG frame MÚI. MÁT stands opposite DÁNG. The centre aisle at MÚI has a raised clock, illuminated watch cases, a cross-facing display and dedicated player clearance. |
| L2 | L2-25 | SÁNG trades from the corridor at z = 35.32 m. The five double-faced cases present shoes to the customer side and to the glass looking over the well. |
| L2 | Atrium edge | Five bracketed troughs project into the void. Their distribution avoids the hanging mirror strips on the south edge. The existing guard is the player boundary. |

The shop geometry follows the same `furnish()` placements used by the movement and resume checks. `retail.ts` associates special joinery with individual lease IDs. The resident sector owns display instances, including curved optical frames, stitched bags, watch trays, sculpted lasts, hanging garments and mannequins. These are shop fixtures. The guest character rigs are unchanged.

`campaigns.ts` draws original illustrated inserts into a shared 1024² sheet on first use. Its use count follows detailed floors and reaches zero on final retirement. The B1 and L2 shaders share the concourse shading method, with independent light fields, floor heights, reflection transforms and targets. `hallLightField` samples the room plan at 4 texels per metre (528 × 384, RGBA8, 811,008 bytes each). A cached planar reflection uses the concourse mesh pass and deliberately omits high-detail merchandise. Glass and mirrors use a view-dependent approximation. They do not reproduce every nearby item.

## L4 setback and Tree Garden

The retained 680.06 m² terrace is part of L4 at +16.92 m. The upper slab edge and its spandrel follow L5. Tower 1's diagonal side runs from (−61.50, 19.70) to (−69.80, 36.90) in building coordinates. The former rectangle intersected the public deck by about 71 m². The aligned footprint and [terrace](plans/L4.svg) have zero polygon overlap.

The registered map shows Garden and Tree Garden as distinct shapes. The planted horseshoe follows the latter, with a recess for the bookshop approach, a turn round the rail and an inset at the tower. The fitted soil area is 197.95 m². The seven slatted benches are clear of the bed. Their real dimensions, the raised stone edge and the glass wall survive mesh retirement in the static collision index. Species, seat count, paving, small radii and exact heights are inferred landscaping.

The 2.56 m automatic opening is centred at (−47.82, 9.70) between the tea room and the bookshop. It uses two sliding leaves and two fixed sidelights. One state drives the model and swept motion. Checkpoints cannot be inside the moving opening. A diagonal return at TRÀ MỘC keeps six fittings and clears the turn from the lift. The studio uses separate lighting and a reflective floor for L4. The outdoor finish receives the original atmosphere's sun, clouds, wetness and night uniforms. Only an active L4 detail group builds the vegetation and seats. Its five instanced plant kits retire with the level.

### West shops

Opposite the lift return, the L4 tea room spans two existing units. The shared table is 6.84 m long and has sixteen chairs. The opposite counter uses a separate working line, urns, a card rail, a register and collection trays. The corner recess is part of the walking path to TRANG. A 1.02 m diameter clearance check runs from local x −47.82 to −68.10 at z 3.41 past the display tables. Angled jacket displays alternate with stacked books and tightly packed spines. Light timber fixtures, a dark slatted portal and suspended strips replace the previous general shelving.

The two shops share a 1024 × 1024 atlas of original jackets, shelf spines and beverage cards. A streamed L4 detail group acquires the atlas and releases it when that floor retires. Instanced joinery and products follow the smaller retail sectors. The [L4 drawing](plans/L4.svg) comes from the same fitted items used for motion.

### View through the L4 door

The bookshop and tea room share the public passage at local x = −47.82. `seesGarden` tests an expanded portal against the camera frustum. An interior view behind a solid return uses the existing gallery layer and temporarily hides the planted group. A second test in `behindOffice` projects the two rear corners of the passage onto the north face of the Pasteur office tower. If both rays land at least 55 cm inside the face, the open-air planting, glass and tower stay in the view while the remote city layer is masked. The exceptions at the curtain wall, outer path and threshold retain the skyline.

For an exposed view, `terraceDetailLod` measures each candidate's world bounds relative to a fixed circle around the whole court. This prevents the selection changing as the visitor crosses the threshold. Only meshes beyond a 46 m guard plus 128 m qualify. A colour-writing mesh must have its top at least 0.6 m below the terrace and span less than 12 percent of its conservative range. Distant, non-writing shadow proxies can also leave this pass. Skinned, morphed and batched meshes keep their normal renderer rules. An instanced group must already have an aggregate box. The filter saves and restores layer masks without retiring street objects or suppressing child objects. It runs on the main view and has a CPU cost proportional to the visible scene graph.

The deck shader uses the same terrace-only finish ID for wet and dry boards. It filters gaps in metres along both grain directions and scatters the reflected sky into a broad horizon. Wetness still comes from the existing city weather. Fourteen tree crowns project approximate shade using the existing sun direction and cloud cover. Their positions and radii come from the plant placements. The approximation adds no target, shadow texture or separate scene pass. It does not model every leaf or building shadow. Wider flowering crowns fit over the rim, smaller rosettes stay near the stone coping and the open centre remains walkable.

## L3 stock, lighting and tenancy boundaries

The stocked wall at SÓNG uses individual horizontal blades, price rails, ankle and heel variants, garment suspension and soft contact masks in front of a slatted backing. A two-tier merchandise table and three-figure entry display reuse their original footprints in `fit.ts`. The physical extent tests turn each displayed form before comparing it with its support.

The local fitting code is divided between `familyFloor.ts`, `familyGoods.ts`, `familySport.ts`, `familyCeiling.ts` and `trackStore.ts`. Instances share geometry for each style and colourway. `trackPrint.ts` draws the launch and activity artwork into a dedicated atlas with gutters in the L3 material lifecycle. The window artwork has two faces. A separate wall or a second renderer is unnecessary. No external photo or trademark artwork is in the texture.

## Dining level and shared lighting

**Implemented.** `sushiPlan` supplies the surveyed unit ID and the curved window path, bar and booth envelopes used by `fit`, the drawing, collision and TSUKI joinery. The unit follows the handed-off 2.52 m opening. The building entrances, flights, lift shafts, ground profile and city edit layer are separate. Other long rooms have a service counter 2.76 m from the back, with the cooking line 0.71 m from the back. The clear strip between those solids is 1.10 m. Short rooms and the open MÂM counter use their own layout.

`diningFront` draws the lit head and shell at distance, with window planting, landscape relief and task lighting only on the detailed shop. `diningMarket`, `diningRoom` and `diningKitchen` build the occupied fixtures from the same plan. Repeated chairs, dishes, bottles and appliances use the existing instancing library. The eight dish and beverage cards share one procedural 1024-square menu atlas. The L5 retail owner acquires it on entry and retires it with the last user. Neighbouring floors keep their own illustration samplers. The upper-floor contact fields and common glass/finish shaders use the existing day, rain and shop uniforms.

## Lê Lợi reflection and rain model

The outside clear coat and the mullions use the corrected city that the player walks through. The street elevation samples the approach road, facing building widths, heights and floor counts, and surviving tree positions. One small RGBA8 texture stores façade coverage and window light, with tree masks at two different depths. The camera ray intersects these depth planes independently. Outside their coverage the existing environment takes over. Window subdivisions, tree shapes and wall colours are an approximation. The map contains no photographs, moving vehicles or projected interior images.

The entrance tangent and centre come from the physical door in `plan.ts`. The inside face reflects the lobby lighting. Outside, rain affects exposed panels, and rays hitting the canopy encounter the fittings before the street. Two uncoated interfaces with index 1.52 approximate glass reflectance. Transmission uses straight alpha over the rendered shop. The seals, supports and trim belong to the moving assemblies and static canopy. The pavement and treads use native wetness, a sheltered strip, attachment darkening and light falloff.

`streetProbe.ts` allocates once on approach within the exterior streaming band. The 768 × 144 compact and 1,280 × 240 regular textures occupy 442,368 and 1,228,800 bytes before mipmaps. They use linear data channels and shared mip filtering. The exterior disposes of its texture. There is no extra camera, mirror render target or shadow light. The renderer, time and weather are owned by the game.

## L4 and L5 player-scale details

The L4 book and tea light fields take their origins and dimensions from the three leases. The bookcase uses the existing print atlas. Every row contains sixteen runs with matching texture crops and page heights. The distant version uses complete rows on the same shelves. The tea case and tables use separate instancing keys so a sealed display tray cannot acquire a table straw.

On L5, the shop frame anchors the limestone courses, the service lights and the projected mesh shadow. The metal links and their penumbra are procedural. The counter uses the same curve as the joinery, place settings and `barChair` transforms. The three seated rigs account for the raised stone inset, cushion height and their own shoe and leg lengths.

`mountSaigonCity` attaches the optional `centreSound` bus to the existing unlocked street effects master. `acousticField` reads the floor plan, feet, view direction, hour and live door, lift and escalator state. Floor selection at the restaurant follows the visible `waveSeam`. The two stride callers first try the active interior and otherwise retain their ordinary footstep calls. The shared gain retains mute and SFX volume control. On departure the interior fades and retires. Unmounting releases its nodes and restores the prior binding. Air, nonverbal crowd texture, machinery, dishes and the short stereo echoes are synthesized locally.
