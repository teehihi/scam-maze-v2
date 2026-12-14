# S06 / Bình Tây: Chị Hạnh's living rice counter

Branch: `feat/v2-living-street-food-vendor` (SCAMMAZE V2 only).
Base: `fbc99a94` (#24: A6 frontage, native HUD and casual voice).

## Design inputs

- [Bếp than trước quán cơm tấm, Hoàng Diệu/Đoàn Văn Bơ](https://thanhnien.vn/com-tam-nuong-suon-tren-lau-1-giua-sai-gon-ngon-binh-dan-khach-an-gan-100kg-suon-ngay-1851432222.htm): open, shallow steel firebox and grill, charcoal under the meat, short distance between working and holding stations.
- [Cơm Tấm Ba Ghiền, grill photography](https://migrationology.com/com-tam-ba-ghien/): irregular glazed meat, dark contact edges and hot translucent smoke. [Night pavement stall footage](https://www.youtube.com/watch?v=xAgZ_99ZsGs) supports waist-height work and the small-scale street setup. Neither source is a game texture or audio file.
- [Cơm tấm Bà Ròm](https://thanhnien.vn/com-tam-ba-rom-32-nam-khien-bao-thuc-khach-sai-gon-me-man-1851250898.htm) for low inset steel holding trays distinct from the grilling surface.
- The canopy takes its compact octagonal silhouette from vendor-grade steel-frame fabric shade rather than an enlarged handheld umbrella. All cloth geometry and weathering are original; the original cart, food catalogue, staff likeness, voices and service assets are retained.

## Runtime wiring

`RiceCounter` attaches this to the existing S06 table and prepared kitchen, within the original outdoor stream radius. The collision remains on the A6 apron. No new global preload, clock, save schema or order action. Ambient state is a pure reconstruction of weekday and the existing fractional Chapter 1 minute. Each deterministic batch has three identities, raw/cooking/turned/cooked/sold locations, independent doneness for each side, tray removal and a different gap before restocking. Unseen demand removes pieces from the finished tray; it is not represented by an actual queue of customers yet.

The authored meat and grill geometry are separated from the baked cart per primitive without replacing the cart. Side heat changes glaze and char in a shader; the socket that moves the tongs carries the same cut. One pooled depth-tested smoke draw, no new smoke texture. Existing recorded grill sound is gated by time, activity and player distance. The utensil contact cue is a separate mono MP3 (8.17–8.48 s, filtered and trimmed) from the same CC0 Freesound 325366 recording documented in [scene06-kitchen.md](../assets/scene06-kitchen.md). It plays once per contact when the kitchen and player are in range. The octagonal rain cover plugs into the existing streak, mist and splash passes, not a parallel weather system. The steel post and its draw cord are behind the cart rather than through the display, and the cloth clears the front vinyl and sloped glass on all four sides. The stove separates for cooling/stowing; the closed cart remains present and receives a fitted cover. Dining still uses the approved table, equipment and service motion, and a mission reservation can still serve Alex outside public hours.

## Review / open acceptance

- Dev-only: `/chapter-meal-lab.html?trade=1&lite=1&shade=1&fps`. A review-only `reviewRiceShift(minuteOfDay, view, rain)` samples the real vendor code at a marked time (views: `wide`, `grill`, `cook`). Ordinary `?start=serve` uses the existing meal entry. This lab is not a Chapter 1 playthrough.
- Foot planting, hand pose around the tongs, closing prop contact, and complete outside-market traffic/collision still need wider gameplay review. Cloth follow-through is an authored deformation, not cloth simulation. Existing ambient audio is reused; clips captured through canvas are silent.
- Simulated customers, separate look poses for their interactions, additional kitchen foley (coals, fabric and trays), subtle heat distortion and complete hand-by-hand inventory/tarp handling are not yet acceptance-complete. Do not treat the draft as final or treat shader/geometry tests as visual approval.

## Follow-up: tongs pickup and release

The previous idle-to-work switch snapped the tongs out of their parked pose as soon as the vendor's palm target existed. The motion now starts and ends at one rack anchor, blends rotation and hand position into the existing food contact, then returns the tongs after the cut is released. While reaching and withdrawing, Hạnh's head target blends back to the handle. No change to the meat transfer times, service take, clock or meal state. The regression test covers all three cut positions and all three actions, including both rack endpoints and continuity across the pickup/release boundaries. The 37 related tests and TypeScript check passed. This is not a finger-by-finger clipping guarantee.

At the seam between the walk and grill idle, the original bake could swing Hạnh around a pelvis more than 2 m from the node origin instead of turning her in place. Ambient motions now pin the actual posed pelvis horizontally to the approach lane, leaving the baked vertical motion unchanged and facing the actual heading for gaze. The original seated/service take is unchanged. Regression coverage is now 38 tests across the five related files.

## Follow-up: closing movement

The original clip staged the animated objects by clock but left Hạnh on the same
service lane. Closing now uses surveyed work positions and a path around the end
of the cart. She approaches the draw cord before it moves, walks to the street
side, finds a physical push rail with both hands and takes steps with the cart,
then grips the front of the cover and releases it to settle. The sequence uses
the existing fractional clock and reconstructs on re-entry. The plate/service
take and the normal grill lane are unchanged; this is not an overhaul of every
packing interaction. Development review angles: `close-pole` and `closing`.

When rolling the cart, only the legs reuse the walk cycle. The upper body
starts from the neutral take, squares to the actual push rail, and leans
slightly into it. Palm targets are assigned by the rendered shoulder sides
before the IK solve, not by which way the baked carrying clip was facing.
