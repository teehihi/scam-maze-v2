# Saigon Centre handoff

- Repository `teehihi/scam-maze-v2`, branch `feat/v2-saigon-centre-reconstruction`. Base `fbc99a94cdda1156252861261834654ec89c2810`. Run `git log -1 --format=%H` and `git status --short` before resuming. Retain any uncommitted work.
- Input SHA-256 `f194fc42359f285edf5550a836ffe88da3ce7345a05be88499f23543fdea3690`. Local backup is in the sibling directory `centre-work/backup/plan-original.json`. Private files stay out of source control. The compiled map lives in `apps/game/src/features/citymap/saigonMap858.json`. Reconstruct the original through `approvedEditorDraft()` and two-space JSON formatting.
- Survey sheets and source imagery are in `../centre-work/refs` on the production workstation. QA logs are under `../centre-work/qa`. The isolated `../centre-base` worktree retains the original main for comparisons.
- Run `pnpm install --frozen-lockfile`, then `pnpm dev:game`. Use the local /saigon entry and normal Chapter 1. The editor uses a separate Vite configuration. Generate its local snapshot with `SCAMMAZE_MAP_EDITOR_WRITE=1 pnpm --filter @scammaze/game exec vitest run src/features/map-editor/snapshot.test.ts`. Use the normal editor without an existing saved draft to check the new default.
- Run `pnpm --filter @scammaze/game exec vitest run src/features/citymap/saigonCentre --maxWorkers=1`, then the wider map and chapter suites, type checks and `pnpm build`.
- See PROGRESS.md and QA.md for current status. Work exclusively on the feature branch. No merge, deployment, paid service or change to the competition project is authorized.
