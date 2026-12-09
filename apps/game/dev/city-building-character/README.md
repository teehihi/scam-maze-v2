# Saigon building character review

Run the game Vite server and open `/dev/city-building-character/` for the skyline.
Use `?before` with the same camera for the prior silhouette and glass pattern,
`?night` for window lighting, and `?view=street` for tube-house storefronts.
Combine `view=street&before` for the street baseline. These are cropped
real-layout rendering checks using the gameplay city renderer, not FPS benchmarks.
The current materials are used by the generated portion of the actual `/saigon` map.

## Design and scope

- Ordinary narrow lots get a story-aware, matte frontage: one shop/housing base
  and repeated upper stories at plausible heights. The entrance never repeats along
  blind walls or on upper setbacks. Selected slabs and canopies reuse the existing
  distance-culled façade geometry batch. Existing district art and mission lots are left alone.
- Generated towers get a chamfered rectangular shaft instead of the legacy round drum.
  Office glazing, residential concrete balconies and screened façades have distinct
  bay widths, parapet proportions and sparse emissive windows. Atlas art is generated
  locally and uses no extra reflection, lighting or shadow render pass.
- Road surfaces, player collision footprints and overall tower heights do not change.
  Existing authored landmarks and the separate Sông Xanh skyline retain their geometry.
  Coverage is map-wide by policy, not a survey or custom asset for every building.
- Reference only: contemporary Phan Văn Hân street frontages near Thị Nghè,
  [ALPHA Tower, V Design Studio](https://vdesignstudio.vn/en/project/alpha-tower-vdesignstudios/),
  and [25 NTMK, DCM Studios](https://dcmstudios.com.vn/wp-content/uploads/2024/12/241216_2024-Selected-Projects-210x210-1.pdf#page=32).
  No reference photographs or Khoa Nguyen models are bundled.

## District follow-up
The `before` comparison now uses the first citywide building review as its baseline.
For the development street view, `style=0` favors older boarding houses, `style=1`
wholesale storefronts, `style=2` modern infill, and `style=3` compact alley houses.
Frontage character changes the ground-storey height, window spacing, signs of use,
roof form and relief. Six tower profiles fit six skins into the same atlas dimensions and reuse the
same main shaft/crown primitive count. No new images or reflection passes are loaded.

## Wide midrise blocks
Use `?view=midrise&style=0`, `style=1` or `style=2` for concrete loggias,
ribbon glazing or narrow masonry bays. Add `&before` to disable only this
midrise pass while preserving the previous tube houses and towers. The
midrise openings use the existing atlas sampler and no new mesh or material.
Where a block already has an upper setback, the proportions vary by style
without changing the podium footprint, top height or number of roof parts.

## Pilot podiums on Hải Thượng Lãn Ông
On the same midrise camera, toggle `&plainPodiums` to compare only the existing
tower bases. The pilot is one sidewalk-linked row of generated lots. Authored
venues, rear walls, street geometry and building footprints remain untouched.
