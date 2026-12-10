# Protected map-editor preview

Build the editor with `vite build --config vite.map-editor.config.ts` from
`apps/game`, then run `node map-editor-preview/build.mjs` to package the
dedicated Worker. Mount it at `/map-editor/` on a preview origin. Do not route
the original game or competition deployment to it.

Configure `MAP_EDITOR_ADMIN_PIN` and a separate random
`MAP_EDITOR_SESSION_KEY` (32+ characters) through the hosting secret manager.
For a private ChatGPT Site, set `MAP_EDITOR_REQUIRE_IDENTITY=1` and keep
access owner-only. The route uses a short-lived owner-bound signed cookie;
all editor bytes, including the map snapshot, require that cookie. Keep
the outer private access boundary; a short PIN is not standalone protection.
Editor drafts are stored locally, with no write access to the project.
