# Saigon main-route props

These original Blender assets came from the approved morning delivery
`SCAMMAZE-Bo-Model-Sai-Gon.zip` (`props/`). The service trolleys come from
`SCAMMAZE-Xe-Day-Binh-Tay-Banh-Cao-Su-Dac.zip`, the revised 200 mm rubber-wheel delivery,
not the earlier prototype. The four previous swaps remain. The previous foreground
delivery bike is a separately generated HY3D model; the authored Blender Wave below is
not claimed as the same asset.

| Runtime GLB | Source | Placement / clearance |
| --- | --- | --- |
| `cargo-bike.glb` | Previous HY3D market delivery bike | Bình Tây frontage (-18.98, -139.48), retained scooter collider, past shutter trim and >5.5 m from road. |
| `lunch-table.glb` | `ban-inox-quan-com.glb` | 3/2 (39.5, -66.6), replaces existing table and seats; existing collider remains. |
| `tea-urn.glb` | `binh-tra-da-mien-phi.glb` | 3/2 (26.5, -66.6), replaces existing tea table and seats; existing collider remains. |
| `wheelie-bin.glb` | `thung-rac-xanh.glb` | Bitexco plaza (70.5, -172), same bin anchor and collider. |
| `plastic-table.glb` | `ban-nhua-ca-phe.glb` | 3/2 (82, -66.6), replaces table/stools, no vendor. |
| `com-tam-board.glb` | `bang-menu-com-tam.glb` | 3/2 (37.88, -66.53), adjacent to lunch table, clear of its seats. |
| `soda-crates.glb` | `ket-nuoc-ngot.glb` | 3/2 (42.42, -66.42), stacked at the back of the lunch frontage. |
| `hydrant-barrier.glb` | `tru-cuu-hoa-va-chan-duong.glb` | 3/2 (17.18, -66.46), frontage-end service barrier, not across the pedestrian lane. |
| `utility-pole.glb` | `cot-dien-sai-gon.glb` | 3/2 (13.5, -66.5), swaps one utility cabinet; wires are overhead, not wall-sized collision. |
| `sugarcane-cart.glb` | `xe-nuoc-mia.glb` | Bình Tây frontage (-17.72, -148.82), selling window faces the apron, not in a gate mouth. |
| `fruit-shoulder-baskets.glb` | `ganh-trai-cay-non-la.glb` | Bình Tây apron (-18.10, -142.32); resting baskets (not a moving NPC). |
| `cyclo.glb` | `xe-xich-lo.glb` | Parked parallel to the market at (-17.87, -118.75); original wheel geometry, muted metal/rubber, no motion claim. |
| `wave-cargo.glb` | `xe-so-cho-hang.glb` | Secondary frontage at (-17.83, -116.10); not a duplicate of the HY3D bike by the shutter. |
| `market-trolley-empty.glb` | `Xe-Day-Binh-Tay-Banh-200mm-Khong-Hang.glb` | Return cart on Bình Tây apron (-18.14, -123.82), clear of Cô Ba's checkpoint and gates. |
| `market-trolley-loaded.glb` | `Xe-Day-Binh-Tay-Banh-200mm-Co-Hang.glb` | Original dry-goods service pocket (-34.88, -108.71); existing collider and signs remain. The source GLB's crates replace its fallback stock instead of duplicating them. |

The 3/2 props leave over 2.8 m curb-side clearance and do not occupy the
intersection throats. The new market apron pieces leave >4 m between their
outer fit envelope and the road. Every new exterior footprint is checked
against the approved map's sidewalk polygons and asphalt cuts before registration.
The original hall entrances and cross paths remain open; road, building and
landmark coordinates have not been edited. The stock service bay still uses its
original floor obstacle. No coffee vendor is included.

The eleven new files preserve source-scale layout, PBR materials and shape,
repacking their embedded geometry with Meshopt and converting the loaded trolley's
own artwork to WebP. They total approximately 1.47 MB, stream only on approach and
do not require a new decoder. Existing geometry stays in place until the real model
is ready. A new street pocket reserves only its own small footprint and keeps a
simple visible proxy if transport fails. Tentatively placed extras will not mount
if their assigned pockets overlap existing solids or a later authored move/cut
takes away the sidewalk. Thin cabinet glass avoids an expensive transmission pass.
