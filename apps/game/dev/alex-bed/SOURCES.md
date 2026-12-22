# Room 607 rehearsal assets

The opt-in Chapter 1 review uses a provisional adult male. It is not approved character art.
No existing cast member was reused. The source for Alex's age and role is
[the M02 recording script](../../../../docs/gameplay/M02_ALEX_RECORDING_SCRIPT.md).
The rehearsal matches the 1.62 m eye line in the [room entrance](../../src/features/roomv2/game/entranceShot.ts).
The build, hair, facial blend and wardrobe are provisional.

The portrait pass follows the project character sheet for the proportions and hair direction
of an original, fictional Alex. The reference stays outside the repository. No pixels from it
are used in the mesh or textures. The face combines MPFB nose, cheek, jaw, lip and eyelid targets
with local offsets. The groom keeps a close short01 crop below raised, swept locks, an offset
part and loose front strands. A separate generated fibre atlas shares a texture with the CC0
crop. Skin variation uses vertex colors and a generated roughness mask.
Closed eyelids and lashes carry their own morph normals. The paired irises are generated on the original eye UVs from
radial fibres, a dark limbal ring, a warm inner collar and shaded sclera. The original
eye image is replaced. Clearcoat reflects actual game lighting without painting a false glint.
The upper lid opens a little more in the neutral shape. Its closure morph cancels the extra
height so the lashes meet. The body exposes EyesClosed and MouthOpen in that order. Only the
lids close during the authored take. The host can call `setMouthOpen(amount)` with a value from 0
to 1 independently of the blink. The final pose returns to rest. No new joints or outfit changes
are involved.

## Source and permitted use

- [MakeHuman / MPFB license](https://static.makehumancommunity.org/about/license.html).
  The CC0 grant covers the **core graphics data**. The GPL add-on and AGPL application code are
  separate. The builder reads data, includes no add-on code and makes no network requests.
- [MPFB data archive](https://files.makehumancommunity.org/releases/mpfb-2.0.6-rc2.zip).
  Use the hm08 OBJ, young male shape targets, eyelid closure and mouth opening targets, game-engine joint definitions
  and CC0 skin weights in the data directory. All 53 joints use the same rest matrices across outfits.
- [System assets and per-item permissions](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html).
  [Archive](https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip).
  System assets used are young_caucasian_male, high-poly eye geometry, eyebrow008, eyelashes01,
  short01, male_casualsuit01 and male_casualsuit06, including source UVs, colors, garment normal
  and ambient occlusion maps. The skinned result masks covered skin. Both garments fit the
  same skeleton. Only the secondary garment and small skin coverage pieces switch visibility.
- [CC0 terms](https://creativecommons.org/publicdomain/zero/1.0/) permit modification,
  retexturing, rigging, commercial game use and public redistribution of the covered data.
  CC0 makes no warranty about other rights. No endorsement or real person's identity is claimed.
  Keep unknown or restricted assets out of the source tree and public outputs.
- [Blender Studio Human Base Meshes 1.4.1](https://www.blender.org/download/demo-files/#assets)
  was evaluated separately. The realistic male base has 10,590 faces, UVs and multiresolution
  detail but no vertex groups on the source body. It is CC0 and is not bundled here.
  [Fab Standard](https://www.fab.com/eula) allows incorporating and adjusting eligible assets
  in a project, but its standalone redistribution restriction prevents assuming a public
  source GLB is covered. No Fab assets, paid services, Windows tools or HY3D assets were used.

## Rebuild

Save the two MakeHuman archives above as `mpfb.zip` and `makehuman_system_assets.zip` in an
external folder. Their exact SHA-256 digests are checked in the builder.
Install workspace dependencies and use the repository's Node version. The garment tangents
come from Three.js's bundled MikkTSpace implementation. With Python 3.11+, NumPy, SciPy
and Pillow, from the workspace root run

```sh
python3 -B apps/game/scripts/alex-bed/export.py /path/to/archives apps/game/src/features/chapter1/alex-bed/alex-607.glb
```

The GLB contains room-local motion, a single shared skin, both outfit meshes and one non-looping
clip. A generic viewer shows the home outfit by default. Keep this file in the development
entry and out of the game asset manifest until likeness, clothing, contacts and integration have
been reviewed.
