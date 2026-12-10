# Private map-editor catalogue source inventory

The existing five catalogue models and their asset IDs are unchanged.

- breeze and classic-shop: original SCAMMAZE v2 standalone design packs (gạch bông gió and tiệm góc Sài Gòn).
- photo-villa: original two-storey reference-villa package, unchanged GLB; no third-party photograph is shipped here.
- hy3d-row: existing HY3D Props Multi-View/Blender shophouse asset from the SCAMMAZE user-reviewed house package, unchanged GLB.
- loggia, modern-villa and limestone-office: exact detail GLBs from `public/assets/saigon/buildings/`; see the corresponding v2 source builds in `assets-src/environments/saigon-buildings/`.

No LOD duplicates, game landmarks, or boarding-house props are included as placeable houses.

## Street house set — HY3D Studio Multi-View

Five original models generated from project-created orthographic reference images. The lightweight GLBs include embedded UV, base color, normal and packed metallic/roughness maps (WebP and Meshopt). Each façade faces +Z in model space. The glazed row uses a shared photographic atlas; it is not a separately adjustable glass surface.
