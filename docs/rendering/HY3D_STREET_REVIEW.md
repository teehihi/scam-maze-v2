# Lý Thái Tổ / hẻm Alex: approved v2 layout
The approved 741-edit layout and the four placed HY3D façades load by default in the v2 Sài Gòn map and the Chapter 1 outdoor world. Pull v2 main and run the normal `pnpm dev:game` command. No separate draft file is required.

- To revisit the 15:30 comparison, open `http://localhost:5174/saigon?debug=1&hud=0&quality=high&weather=clear&hour=15.5&t=-9,-46&ty=.12&yaw=-1.58&pitch=.20`. Use the port shown by Vite if it differs.
- `map=base` temporarily bypasses the approved map, `hy3dStreets=1` previews alternate façades; normal gameplay follows the editor’s selected house models and sizes, and `alexReflection=single` compares the older glass reflection probe.
- The overlapping Bình Tây annex is still a separate experiment, not part of normal gameplay. The original competition repository and deployments are unaffected.
