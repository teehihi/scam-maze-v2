# Chapter 1 • Scene 06 rice counter

These are original Blender models, not HY3D scans, AI stills or photographic billboards. The menu follows the V6 orders for grilled pork, fried chicken, pork braised with egg and fried egg. Visual references (not redistributed or texture sources): [Cơm Tấm Ba Ghiền, Michelin Guide](https://guide.michelin.com/th/en/ho-chi-minh/ho-chi-minh_2978179/restaurant/com-tam-ba-ghien), [Cơm Tấm Bà Mười](https://mytour.vn/vi/blog/bai-viet/kham-pha-com-tam-ba-muoi-diem-hen-dem-sai-gon-soi-dong.html), [Cơm Gà Chiên Nước Mắm Cô Béo](https://www.momo.vn/page/9823644), [Thịt kho tàu, Sophie Pham](https://delightfulplate.com/vietnamese-caramelized-pork-belly-thit-kho-tau/) and [Song Sinh, Nguyễn Thị Minh Khai](https://shopeefood.vn/ho-chi-minh/song-sinh-com-tam-binh-dan-nguyen-thi-minh-khai). The distinguishing details are a broad caramelized chop with uneven char, broken rice dressed with scallion oil, a fan of cucumber and tomato and a small nest of daikon and carrot.

## Rebuild

The baked files in `apps/game/public/assets/chapter1/rice/` are ready to use. No Blender or image tools are needed to play. To re-author, use Blender 4.3 with NumPy, Pillow and SciPy available in its Python environment and the workspace development packages installed. From the repository root:

```sh
out="$(mktemp -d)"
blender --factory-startup --background --python-exit-code 1 --python scripts/asset-build/rice_counter.py -- "$out"
node scripts/asset-build/rice_pack.mjs "$out"
pnpm --filter @scammaze/game exec vitest run src/features/testbus/openworld/simulation/riceDish.test.ts
```

The Blender script bakes the surfaces, UVs, albedo and tangent-space normal textures offline, using a fixed seed. The packer deduplicates buffers, quantizes and applies meshopt compression **without** joining across gameplay boundaries. Do not optimize with a flat scene merge. Scene units after export are metres, Y up; +Z faces Alex. The root sits at the underside of the tray, directly under the plate centre.

- `setting.glb`: 24 cm porcelain plate, rolled steel tray, soup, dipping bowl, tea, chopsticks; six patches of one continuous rice mound and two independently removable vegetable portions.
- `pork.glb`, `chicken.glb`, `braised.glb`, `egg.glb`: four portions each. Only the selected order's protein is requested.
- Do not animate the quantized mesh scale. The loader creates unscaled sockets with bottom-centred pivots so a lifted bite can travel with the spoon. The narrative's existing `mouthfuls` array owns the visibility order. A saved bite count is applied even when the scene resumes before the model finishes loading.
- Call `dispose()` before disposing the table and handoff roots, to prevent a late model from reattaching after a scene exit. A failed or cancelled request resolves `ready` to false and releases any partial response.
- The handled spoon is a separate animated prop, not baked onto the tray. Inspect the serving sequence, utensil contact and camera clearance in the live restaurant as well as the isolated assets.

### Surface contact and menu photography

The plate material uses a 4-row × 8-column, 1024×512 contact atlas projected from the
actual portion meshes. Each row follows the export order (pork, egg, chicken,
braised); columns 0 through 6 represent the remaining portions, with a spare
white column at the edge. The material samples one cell without additional
shadow passes. The footprint changes at lift, including interrupted or restored
bites. Until the vendor puts the last cut on the plate, it uses the empty cell
to avoid showing the shadow of an item still between the tongs. If the order of `mouthfuls` changes, update `bake_prints()` accordingly.

The four transparent WebP menu photos are 320×240 downsampled renders of the
loaded meshes, not gameplay or substitute food sprites. To recapture after a
model change, wait for `ready`, frame only the plate and portions with a
perspective camera at (0.012, 0.283, 0.175) m, target (0, 0.008, 0.012), 43.3°
vertical field of view, and render at double size before downsampling. Use an
antialiased transparent WebGL canvas, neutral studio light and ACES filmic
tone mapping; exclude the tray, side bowls, tea and chopsticks from menu icons.

### Asset budget and verification

Measured on the shipped files. An order uses the common set and **one** main,
not the sum of the menu. This table is mesh data, not a gameplay benchmark.
For example, the pork tray takes 1,727,212 bytes to fetch before HTTP overhead.
Its 82,446 indexed triangles do not include the separate interactive spoon
or the extra raster pass for the translucent faces of the tea glass.

| GLB | bytes | indexed triangles | primitives |
| --- | ---: | ---: | ---: |
| setting | 1,219,888 | 66,626 | 29 |
| pork | 507,324 | 15,820 | 12 |
| chicken | 559,328 | 15,904 | 12 |
| braised | 501,388 | 7,176 | 11 |
| egg | 319,868 | 16,430 | 8 |

The focused tests decode the actual packed meshes in Node with image decoding
stubbed. They check all four orders, restored bite visibility, plate contact UV
offsets, pickup pivots, real scale, mesh budgets and disposal after a late or
failed load. They are not a substitute for the browser check: verify glass
transparency, grazing angles on cut surfaces, full and half-eaten portions and
the clean plate in the same light, as well as serving and Continue in Scene 06.
