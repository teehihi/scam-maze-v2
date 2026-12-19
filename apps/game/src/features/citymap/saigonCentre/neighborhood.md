# Saigon Centre neighborhood visitors

Only the seven optimized GLBs under apps/game/public/assets/testbus/ow/models are distributed. No original archives, Blender files or Renderpeople data are included.

## Attribution for aunt-lan.optimized.glb

Adapted from [Yinn – Young Asian Female – Rigged](https://www.fab.com/listings/255a83dd-ad1e-420b-b8fb-e59d4f79f22b) by Tony Flanagan, [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). The Fab listing identifies the license as CC-BY. The owner supplied the official Blender ZIP. Only the Yiin.Body mesh coordinates were extracted. The original rig, materials, textures and clothing are unused. The derivative incorporates the age blend, new rest pose, CC0 wardrobe, skin and hair, tote, new animation and rig, simplification and compression described below. This attribution is also embedded in the GLB.

## Public source downloads

- MakeHuman Community, [CC0 core assets](https://static.makehumancommunity.org/about/license.html). Downloaded base.obj under makehuman/data/3dobjs and asian-female-old, asian-female-young and asian-male-young under makehuman/data/targets/macrodetails from the [official source repository](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data). The files also state the CC0 release in their headers.
- Official MakeHuman Community asset catalog, CC0 archives downloaded via the first mirror on each page. [System assets](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) by makehuman_system include low-poly eyes with brown texture, bob02, ponytail01, bob01, short02, short04, young_asian_male, middleage_asian_female, old_asian_female, young_asian_female, middleage_asian_male and shoes01.
- [Shirts01](https://static.makehumancommunity.org/assets/assetpacks/shirts01.html), [Pants01](https://static.makehumancommunity.org/assets/assetpacks/pants01.html) and [Shoes01](https://static.makehumancommunity.org/assets/assetpacks/shoes01.html) from the CC0 downloads. Credits below follow the fitting metadata.

## Adaptations

- aunt-lan uses 74% Yinn geometry and 26% of an 80/20 old and young female blend, bob02, Joel Palmius's crude female T-shirt with a new floral print, MRT's harem pants in navy and ballet flats, plus a canvas shoulder bag.
- student-mai uses the young female target, ponytail01, MRT's basic tucked T-shirt, wool pants and MJ cloth shoes with a blue backpack.
- uncle-hai uses the young male body target with middle-aged skin, short02, Namuhekam's polo, Cortu Johnstone's cargo pants and shoes01.
- visitor-thu (L1) uses a 68/32 young and old female blend, middle-aged skin, bob01, MRT’s tucked T-shirt in rose, wool pants and MJ cloth shoes.
- visitor-loc (B2) uses the young male target and skin, short04, Namuhekam’s polo in blue, Cortu Johnstone’s cargo pants in navy and shoes01. Both new visitors are MakeHuman characters, not scans.

- server-an uses a 96/4 young and old female mix, short03, MRT's tucked T-shirt, wool pants and MJ cloth shoes with a custom waist apron.
- cashier-vy uses a 47/53 young and old female mix, middle-aged skin, braid01, MRT's tucked T-shirt, harem pants and ballet flats, a badge and a reaching gesture.

The assets were fitted using the .mhclo barycentric offsets, with covered skin removed, custom shoulder and leg rest poses, original bags, a ten-joint base skin and looping idle and walk tracks. Lan also has two elbow joints and a grip joint for the hand-carried tote. Her right fingers curl around its handle. The gallery drives these joints from stride phase. Color maps are at most 1024 px. The GLBs use gltfpack mesh simplification and Meshopt compression. Replacement models should face +Z, be grounded at rest and carry in-place idle and walk clips. The gallery scales each to its assigned height.

## In-game review

Use /saigon?debug=1&hud=0&t=473.9,-33.8&ty=.72&yaw=0&pitch=-.12&hour=13&weather=clear for L1. Lan, Mai, Hai, Thu and Loc visit from 09:00 until 22:00 in game time. A walking pair uses existing juno3 and manvn models. For B2 use /saigon?debug=1&hud=0&t=486.9,-24.5&ty=-9.08&yaw=-.05&pitch=-.24&hour=13. Short walks use staggered waits. The gallery rigs and MakeHuman visitors use distance-driven foot placements, while B2 juno3 and rowan use speed-scaled walk clips.

An is the regular GoGi server on L5. She uses the existing server's clear service aisle, and does not spawn in the L1 staff preview. Vy and the temporary L1 counter can still be reviewed at /saigon?debug=1&staffPreview=1&hud=0&t=480.95,-35.85&ty=.72&yaw=0&pitch=-.22&hour=13; both flags are required.
