# Scene 02 seafood delivery
The porter is a newly designed fictional worker, not the street pedestrian previously used in the scene. Work clothes, rubber boots and handling reference: [Bình Điền's night-shift porters](https://thanhnien.vn/noi-khong-ngu-giua-sai-gon-thoi-gian-cach-ky-2-chat-dang-phan-doi-boc-xep-1851078289.htm) and [fish shipments into Bình Điền's stalls](https://vnexpress.net/cho-ca-loc-lon-nhat-sai-gon-nhon-nhip-ngay-via-than-tai-3536673.html). For the crates and ice arrangement see the user-supplied design sheet and [the local wholesaler's filmed cooler](https://www.tiktok.com/@tranvannambinhdien/video/7718186801747299602). Source reportage imagery and generation reference sheets are not shipped.
- HY3D generated a separate 50k mesh from four orthographic views. The game asset has a locally baked 1024 px UV atlas, 28,500 triangles, a 1.72 m 23-joint UE-style rig, and Meshopt compression.
- The scene retargets the game's idle/walk clips onto this rig and uses an articulated two-arm reach for the lift, turn and set-down. If loading the new asset fails, the director does not substitute the old pedestrian or a capsule.

## Atlas seam repair (S02)

The original porter had 44 isolated head triangles mapped entirely to unpainted black gutters. This was not a skin-tone or lighting problem. Only their 126 UV vertices changed; all other UVs and the base-color WebP are original. The replacement uses nearby head surfaces on the same scan, not new skin or a different portrait.

To audit the binary against the pre-repair asset, decode both with Meshopt, compare normalized `TEXCOORD_0` per vertex, then index the changed mask by triangles. Exactly 44 triangles should have all three vertices changed, zero partial triangles; every changed vertex is head-dominant. The other attributes, indices, inverse binds, and image must compare byte-for-byte. The WebP SHA-256 is `061a5eade100d4090113a7b1a187ca8639544a2eb48bdad85b28c030f5bc28c0`.

For the coverage check, sample each affected triangle at barycentric coordinates (i, j, 9−i−j)/9 with non-negative integer components, bilinear filtering at UV × 1024 − 0.5 and no vertical flip. The 2,420 samples previously had maximum RGB channel 0–1; after the repair they span 26–192. This check identifies gutter reads, not anatomical or facial quality. The two gloved hands remain wrist-driven; the source skeleton does not include finger joints.

## Follow-up: body atlas and clothing separation

Against `1149862`, the next pass remaps a further 319 isolated black triangles
(893 UV vertices, zero partially changed triangles). At the same 55 samples
per triangle, peak RGB was 0–1 before and 29–189 after GLB quantisation.
The atlas, rest positions, normals, inverse binds, vertex weights, joints and
indices are unchanged. Welding by position for inspection gives one closed
component with 14,252 positions and 42,750 edges, each used twice. This rules
out open edges, not bad shapes or colours in the original scan.

Only the delivery shader uses the visor, shirt, lid and lip treatment. The
stock bake projected skin onto the bill and collar; their colour boundaries
now follow the bind-space scan through skinning. The porter retains the
original voice clock, facial deformation, glove geometry, reach and cargo clips.
Visually checked with the delivery rig in isolation; this is not a new scan.
Mouth/nose detail remains constrained by the projected source and stock
topology; individual digits cannot articulate with the current skeleton.
