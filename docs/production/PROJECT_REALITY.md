# Project Reality · SCAMMAZE V2

**Goal:** make Saigon recognizable through its buildings, materials, everyday work, traffic, and weather. Preserve the game's story about trust, pressure and choices.

**Repository boundary:** development in `teehihi/scam-maze-v2` only. The original Kiroween repository, submitted build, and competition deployment stay untouched. Pushing V2 source is not authorization to deploy it. Keep exported city-editor data authoritative and keep Alex's accommodation and critical mission anchors intact.

## Baseline and release gate

The starting reference, [V2 001d54e](https://github.com/teehihi/scam-maze-v2/commit/001d54e1baf0b47e5748cecd1a5716fad9797d05), already includes 24 reviewed house models used in 27 placements, the five City Garden towers, street dressing and the compact working fish bay. Do not replace reviewed assets with generated stand-ins merely to populate slots. The new release is evaluated against **the 799-operation author map**, including the previously unrepresented native props. The market annex goes into ordinary play, not behind a preview flag.

| Check | Evidence and limitations |
| --- | --- |
| World editor | 2D/3D browser round trip: all 799 raw author operations survived import/export. The three existing overlap warnings remain visible. The editor's ramp previews alone do not prove gameplay rendering. |
| Lý Thái Tổ crossings | Geometry and path tests use the actual authored crossing positions; retain the distinct unedited east zebra at Điện Biên Phủ. Remove obstructing median/collider segments as well as old paint. |
| Sidewalk | In the approved street, polygon ownership removes the overlapping legacy top and slab; where only native pavement remains, it uses the same world-aligned Q10 red fan tile. Distinct interior floors and plazas are not sidewalk tiles. |
| Bình Tây | Verify the public entrance through Tôn Thất Tùng, shifted southern hall, connection to the existing market, stock/collisions and one working fish bay. The expanded layout follows the rectangles in the authored game map; it is not a survey of the real market. |
| Market people | Authored HY3D courier animation keeps the phone at the ear with a planted-foot walk and turn, and the existing fish sellers retain their rigs. Static models are not reported as animated. No new coffee vendor. |
| Traffic simulation | Green-queue regression moved from 0/8 to 8/8 vehicles entering correctly. A separate 180-second latest-map stress replay recorded eight pedestrian passages inside the stripes and zero severe sampled overlaps. These are simulation tests, not live performance. |
| Prior visual baseline | A low software-renderer capture at Thị Nghè measured 78 Three.js draw calls and 290,443 submitted triangles in the last render. A Nguyễn Trãi still measured 237 and 700,127 in an early render. Neither is full-pass timing or a 30/60 FPS claim. |

Browser fixtures are useful to inspect real composed models, rig joints and market geometry; they are **not** full-game proof. Full `/saigon` capture, a real New Game/Continue workflow, traversing each focus area, and a sustained hardware frame-time trace are separate checks. Record any failed capture and the renderer used. Compare screenshots at the same camera and environment with equivalent asset-ready states.

## Next development cycle

After the release clears its gates, prioritize Thị Nghè and Bình Tây as distinct flagship districts. Start a fresh, isolated development branch from the verified V2 head. Play the actual game first, find the most consequential defective scene or interaction, capture a like-for-like baseline, implement, replay, and measure. Keep original evaluation artifacts and source licenses; do not infer quality from tests or report GPU FPS from SwiftShader. Preserve saved progress, phone/inventory, missions, Bus 06, collisions, and world editor synchronization.
