# Lý Thái Tổ / hẻm Alex: HY3D street review
This branch is a local comparison build for SCAMMAZE v2. It does not update or deploy the competition version.

1. Copy the owner's privately shared `draftCityPayload.local.json` to `apps/game/src/features/citymap/`. It is deliberately absent from Git. A private base map snapshot can be copied to `apps/game/public/map-editor/saigon-v2.json` if the map editor is also needed.
2. In the repository root run `pnpm install --frozen-lockfile` and `VITE_SCAMMAZE_DRAFT_REVIEW=1 pnpm dev:game`.
3. Open `http://localhost:5174/saigon?draftReview=1&debug=1&hud=0&quality=high&weather=clear&hour=15.5&t=-9,-46&ty=.12&yaw=-1.58&pitch=.20`. Use the actual port shown by Vite if it differs.

Use `&hy3dStreets=0` to compare the older façades, or `&alexReflection=single` to compare the older glass reflection probe. Neither option changes the saved map, traffic or collision. High requires a hardware WebGL renderer; a software context falls back to compatibility mode. The restricted screenshot framing used during testing is not part of this branch.
