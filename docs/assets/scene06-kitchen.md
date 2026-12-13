# Mission 03 • Bình Tây rice kitchen (06, 08)

The V6 kitchen contains the red vinyl menu, sloping glass, plate stacks,
hot rice pot, paddle, spring tongs, four stainless pans and adjoining charcoal
grill. The menu and prices match the four options in `riceMeal.ts`. Stock is
baked from the game's actual Blender food asset export; it does not fetch four
playable meals to draw the shopfront. Worktop contact stains, satin wear and
rail wear are seeded offline. The three cuts on the grill are shaped in
metre space, across the grain, glaze and meat together. A separate browning
pass lines up scorch marks with the 21 mm grate pitch. Their bases are
seated individually on the grate; no player portions are deformed. Dimensions are metres throughout.

## Rebuild

From the repository root, with Blender, DejaVu Sans Bold and the game
dependencies installed:

```sh
blender -b -t 1 --factory-startup --python scripts/asset-build/rice_kitchen.py -- /tmp/rice-kitchen
node scripts/asset-build/rice_kitchen_pack.mjs /tmp/rice-kitchen
python3 scripts/asset-build/rice_vendor_visemes.py --check
# Optional, with the CC0 source linked below:
python3 scripts/asset-build/rice_grill_audio.py /path/to/325366_2392999-hq.mp3
cd apps/game
node_modules/.bin/vitest run --maxWorkers=1 src/features/testbus/openworld/simulation/riceVendor*.test.ts src/features/testbus/openworld/world/riceKitchen.test.ts
```

The packer reads four in-game menu WebP images, baked `setting.glb` and the four mains in
`apps/game/public/assets/chapter1/rice/`. Pass a second argument to read
that folder from a different V2 worktree. The facial baker uses the same
original bilingual MP3s and exact screenplay strings as the game. It pins
both to SHA-256 and creates no new recordings.

## Service integration and limitations

* The scene streams the kitchen only within 26 m of the surveyed pavement
  near the existing lunch table. No geometry or collision is placed through
  Alex, another fixture, a shutter or a road. A failed decode cannot leave an
  invisible collider. The grill responds to proximity, gameplay SFX gain and
  trading hours; its volume falls during spoken vendor lines.
* The meal owns a single tray and only the restaurant reducer may accept a
  served order. The motion solver works from the live table height, dish and
  seat transform. Cook positions are relative to the table centre at street
  level, facing +X at the cart. Wrist and ankle targets are solved without
  changing segment lengths. The solver cannot initiate a bite or bill.
* The dedicated human model is **not integrated**. No approved likeness was
  identifiable among the available references. Do not substitute another
  character. When the correct rig is available, bind its `act` and `say`
  callbacks using `bindRiceMerchant(surface, merchant)` after kitchen mount
  and before ordering. Release the binding on disposal. A real asset pass
  still needs wrist, toe, facial morph, clothing and trajectory review. The
  developer rig is not a rendered merchant, nor is controller QA gameplay.
  Until then, the merchant reports unavailable and the restaurant preserves
  a single-table fallback. No rig lines or alternate person ship on screen.

## Attribution

* Original cart, tools and grill built in Blender; cabinet dimensions and
  display arrangement informed by [Thanh Niên](https://thanhnien.vn/com-tam-la-45-nam-cua-vo-chong-gia-o-tphcm-ky-luc-ban-1-tieng-het-185231109104011008.htm)
  and [CaféF](https://cafef.vn/quan-com-tam-duy-nhat-o-sai-gon-co-mon-cha-cua-nuong-noi-gang-dinh-nhat-la-mieng-suon-bu-tran-dia-188230906154050217.chn).
  Grate patina, meat cuts and char references: [Thanh Niên, District 8](https://thanhnien.vn/quan-com-tam-o-tphcm-ban-chi-1-tieng-cua-3-anh-em-ruot-song-thi-nen-biet-du-185230720134023267.htm)
  and [Vietnam Découverte](https://vietnamdecouverte.com/pic/blog/images/thit-nuong-com-tam.jpg).
  No photograph, brand, face or character from the articles is embedded.
* [Sizzle Mhh.mp3 — guterton.wav, Freesound 325366](https://freesound.org/people/guterton.wav/sounds/325366/),
  recorded frying meat, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
  [HQ preview](https://cdn.freesound.org/previews/325/325366_2392999-hq.mp3),
  SHA-256 `6af7c3f7e0bec7ff839c276d6c9ce8bd65f1f4149036158df9aa6cda70162118`.
  Extracted 0.20–4.30 s, removed utensil clatter, high-pass 130 Hz, low-pass
  11.2 kHz, circular quarter-second equal-power crossfade, mono MP3 at
  32 kHz / 80 kbps, stripped metadata. The loop under
  `audio/chapter1/rice/grill.mp3` is not synthetic or a voice replacement.

## Upper service bay · S06

The street faces local +Z; the seller reaches in from −Z. Two framed bypass
panes (`RiceGlassLeft`, `RiceGlassRight`) run on separate tracks, 22 mm apart.
The loaded kitchen exposes `slideGlass('left' | 'right', 0..1)` with 434 mm
travel for the selected leaf; `park()` resets both. Use it for reaching the
upper condiment bay, **not** for every meal: the four hot pans, rice cooker and
tools are continuously accessible below it. There is no new actor or automatic
door gesture. The shelf underside is 1.185 m above the pavement. Trays of
pickles, greens and scallion oil, takeaway containers, the lidded pot and
castors are offline geometry only. The sign follows `riceMenu`: sườn nướng
35.000, gà chiên 30.000, thịt kho trứng 30.000, trứng ốp la 20.000 đồng.
The approved owner-supplied reference informs the rake of the glazing,
stainless belt, compact task light and three-sided red sign. Only the four
game meal renders are embedded in the print; no vendor logo, contact number,
photo or watermark was copied. The right-hand service leaf is stored vertically
on its own hinge (authoring pivot .789, .786, 0 along local Z; the packed
mesh is re-centred, so create a parent at that pivot first); do not swing it into the
sidewalk without authoring and reserving the deployed space. The adjacent
grill prevents placing a deployed shelf on the left. No runtime leaf animation
is bound. Reference for the separate garnish/packing shelf:
[Thanh Niên, District 5](https://thanhnien.vn/com-tam-30-nam-o-tphcm-kin-ban-vi-mai-cua-chien-doc-la-cua-2-me-con-185230622194728876.htm).
No source imagery embedded. The four playable dishes and table remain separate.

Run `riceGlass.test.ts` alongside the kitchen and tray tests. It checks the
decoded fixture bounds, full travel and reset of both doors, and tool grip
heights through prep for four dishes and two seats. It does not certify a
merchant mesh or full-body collision. The packed kitchen is 869,460 bytes,
47,004 triangles, 44 primitives (previously 893,808 / 49,601 / 39).

## Lift-off cooker and steel finish

The owner’s inox reference supersedes the previous cream shell. The unbranded
open cooker also takes its separate steel lid, insulated handles,
feet and aluminium liner cues from [Sharp's Vietnamese commercial cooker](https://vn.sharp/noi-com-dien/ksh-d77v);
the appliance proportions are tailored to the existing game scoop arc. The lid
is parked flat on a rack below the workstation, not connected to a fake hinge.
The separate RiceLid mesh is parented under RiceLidPivot, positioned at
(-.464, .53, .12) after compression. When adding a lid action, reparent this
pivot preserving world transform, then animate to the vessel; never rotate it
in place through the rack. RiceCooker, RiceLiner, RiceCable and stock-setting
are separate from the existing moving RicePaddle. The stock bed and wood
grain are generated from scratch, not taken from the reference or a meal.
Lid handling, switch actuation and stock depletion are not animated here.
Two downward probes in `riceGlass.test.ts` test the open well against the
shipped geometry; two more hit the lid grip and dome below the worktop.
The cart shares colour and roughness maps between folded sheet and rolled
steel, with separate fascia grain and scuff coordinates. The garnish colours
share one vertex-coloured primitive. The switch uses its own bilingual decal. No playable meal
asset or service animation changed.
