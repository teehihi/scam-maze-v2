# Private map-editor catalogue source inventory

The existing five catalogue models and their asset IDs are unchanged.

- breeze and classic-shop: original SCAMMAZE v2 standalone design packs (gạch bông gió and tiệm góc Sài Gòn).
- photo-villa: original two-storey reference-villa package, unchanged GLB; no third-party photograph is shipped here.
- hy3d-row: existing HY3D Props Multi-View/Blender shophouse asset from the SCAMMAZE user-reviewed house package, unchanged GLB.
- loggia, modern-villa and limestone-office: exact detail GLBs from `public/assets/saigon/buildings/`; see the corresponding v2 source builds in `assets-src/environments/saigon-buildings/`.

No LOD duplicates, game landmarks, or boarding-house props are included as placeable houses.

## Street house set — HY3D Studio Multi-View

Five original models generated from project-created orthographic reference images. The lightweight GLBs include embedded UV, base color, normal and packed metallic/roughness maps (WebP and Meshopt). Each façade faces +Z in model space. The glazed row uses a shared photographic atlas; it is not a separately adjustable glass surface.

## Main route house replacements

The `morning/` files are byte-identical, selected from the owner-reviewed
SCAMMAZE Sài Gòn model pack. They are used as close-range game appearances,
not new terrain or standalone map editor items.

| Game file | Source in handoff pack | Triangles | Textures |
| --- | --- | ---: | ---: |
| `morning/cholon-apartment.glb` | `house1/02-chung-cu-cu.glb` | 14,448 | 8 |
| `morning/cholon-grocery.glb` | `house1/04-nha-hem-tap-hoa.glb` | 16,966 | 9 |
| `morning/cholon-business.glb` | `house1/08-nha-pho-kinh-doanh.glb` | 8,878 | 7 |
| `morning/rounded-retail.glb` | `house2/H2-02.glb` | 11,416 | 5 |

Placement references only; no reference photograph is included in the game:

- Chợ Lớn: [street shophouses](https://commons.wikimedia.org/wiki/File:Cho_Lon_shophouses.jpg),
  [Tim Doling's building survey and photographs](https://www.historicvietnam.com/shophouse-architecture/),
  and [Bình Tây cultural site record](https://cdt.gov.vn/data/cho-binh-tay).
  Low shophouses use a street-level shop with living quarters and recessed balconies
  above; taller plots use different older concrete, deep loggia, and rebuilt-shop
  fronts. Do not replace the actual market, courtyard, or entrance.
- Ba Tháng Hai: [Cao Thắng intersection photo](https://commons.wikimedia.org/wiki/File:Cao_Thang_Va_Ba_thang_hai_phuong_12,_Qu%E1%BA%ADn_10,_TPHCM,_Vi%E1%BB%87t_Nam_-_panoramio.jpg)
  and [ward 10 streetscape](https://commons.wikimedia.org/wiki/File:Ba_thang_hai_street-_ph%C6%B0%E1%BB%9Dng_10%2C_Qu%E1%BA%ADn_10%2C_TPHCM%2C_Vi%E1%BB%87t_Nam_-_panoramio.jpg).
  Preserve the commercial edge and mix older small-apartment frontages with
  newer glass rather than using an entire row of identical towers.
- Downtown: [Hồ Tùng Mậu streetscape](https://commons.wikimedia.org/wiki/File:Ho_Tung_Mau_Street,_Saigon_(52681213879).jpg).
  Use the office model only on compatible taller lots near the downtown approach;
  do not mistake Bitexco itself for a replacement or pretend these are exact address surveys.

The original colliders, road surfaces, saved house choices and Alex's boarding
house are unchanged. The mapping table only selects reviewed static parcel
identities and has no authority to move or create a building.


## Approved Sài Gòn house pack rollout

The additional 20 models use the exact v2 owner-reviewed Sài Gòn asset pack
(City art handoff, December 11). The reproducible
`apps/game/scripts/optimizeMorningHouses.mjs` pass optimizes scene grouping,
losslessly compresses geometry streams with Meshopt after quantization, and
keeps the texture-bearing House 1/2 assets on embedded WebP atlases. The
original House 3 pack derives its visuals from mesh detailing and separate PBR
materials, not image textures; no flat photo overlays were introduced.
The initial four GLBs remain byte-identical to their exports.

Every entry below is selected at an exact existing parcel fingerprint, with
no layout override. Narrow shophouses stay on ordinary residential or retail
street edges, foreign-style villas and the single-floor house use compatible
courtyard lots, and the wider shops use broader existing sites. Roof
silhouette adaptations do not extend beyond the existing bounds. The address
labels describe **map streets**, not claims about exact real-world buildings.

| Source model | Game asset (`morning/`) | Existing parcels |
| --- | --- | --- |
| `house1/01-nha-ong-ba-tang.glb` | `nha-ong-ba-tang.glb` | `bd-681` |
| `house1/02-chung-cu-cu.glb` | `cholon-apartment.glb` | `base:building:2468` |
| `house1/03-nha-phap-cua-chop.glb` | `nha-phap-cua-chop.glb` | `bd-4028` |
| `house1/04-nha-hem-tap-hoa.glb` | `cholon-grocery.glb` | `bd-802`, `bd-818` |
| `house1/05-nha-ong-hien-dai.glb` | `nha-ong-hien-dai.glb` | `bd-1003` |
| `house1/06-ca-phe-goc-pho.glb` | `ca-phe-goc-pho.glb` | `bd-1494` |
| `house1/07-nha-cap-bon.glb` | `nha-cap-bon.glb` | `bd-3747` |
| `house1/08-nha-pho-kinh-doanh.glb` | `cholon-business.glb` | `bd-801`, `bd-806`, `bd-823` |
| `house2/H2-01.glb` | `h2-01.glb` | `bd-1008` |
| `house2/H2-02.glb` | `rounded-retail.glb` | `base:building:2466` |
| `house2/H2-03.glb` | `h2-03.glb` | `bd-1006` |
| `house2/H2-04.glb` | `h2-04.glb` | `bd-1012` |
| `house2/H2-05.glb` | `h2-05.glb` | `bd-1874` |
| `house2/H2-06.glb` | `h2-06.glb` | `bd-591` |
| `house2/H2-07.glb` | `h2-07.glb` | `bd-469` |
| `house2/H2-08.glb` | `h2-08.glb` | `bd-1880` |
| `house3/01-biet-thu-phap-cafe.glb` | `biet-thu-phap-cafe.glb` | `bd-1506` |
| `house3/02-hien-dai-mien-nam-1960.glb` | `hien-dai-mien-nam-1960.glb` | `bd-1523` |
| `house3/03-nha-pho-goc-cafe.glb` | `nha-pho-goc-cafe.glb` | `bd-1233` |
| `house3/04-biet-thu-dong-duong.glb` | `biet-thu-dong-duong.glb` | `bd-4023` |
| `house3/05-cafe-boutique-cau-thang.glb` | `cafe-boutique-cau-thang.glb` | `bd-1271` |
| `house3/06-nha-pho-xanh-nhiet-doi.glb` | `nha-pho-xanh-nhiet-doi.glb` | `bd-1479` |
| `house3/07-van-phong-gach-thong-gio.glb` | `van-phong-gach-thong-gio.glb` | `bd-1513` |
| `house3/08-biet-thu-san-vuon.glb` | `biet-thu-san-vuon.glb` | `bd-3945` |

Verified with the production parcel planner and streaming/mount logic against
the approved native geometry and edits. All 24 assets are used across 27
near-range replacements; additional contextual art from other packs is unchanged.
Legacy appearance is kept until successful upload and at long range.
The renderer does not eagerly fetch the GLBs at boot: a reviewed morning lot
must be within 60 m. Visible swaps retain the 38/48 m hysteresis.
