# Saigon Centre handoff

- Repository `teehihi/scam-maze-v2`, branch `feat/v2-saigon-centre-reconstruction`. Base `fbc99a94cdda1156252861261834654ec89c2810`. Run `git log -1 --format=%H` and `git status --short` before resuming. Retain any uncommitted work.
- [Draft pull request 26](https://github.com/teehihi/scam-maze-v2/pull/26). Import checkpoint `dd9dcda39f5207736dd5e8c7b74cb5dbbd16c852`. Each subsequent checkpoint records the verified predecessor to avoid self-referential hashes.
- The editor command is `pnpm --filter @scammaze/game exec vite --config vite.map-editor.config.ts --host 127.0.0.1`. Open /map-editor.html, search for Saigon Centre, then switch to 3D. The protected preview shows architectural massing. The full interior belongs to the game.
- Input SHA-256 `f194fc42359f285edf5550a836ffe88da3ce7345a05be88499f23543fdea3690`. Local backup is in the sibling directory `centre-work/backup/plan-original.json`. Private files stay out of source control. The compiled map lives in `apps/game/src/features/citymap/saigonMap858.json`. Reconstruct the original through `approvedEditorDraft()` and two-space JSON formatting.
- Survey sheets and source imagery are in `../centre-work/refs` on the production workstation. QA logs are under `../centre-work/qa`. Recreate the baseline from the recorded main SHA in an isolated checkout if further comparisons are needed.
- Run `pnpm install --frozen-lockfile`, then `pnpm dev:game`. Use the local /saigon entry and normal Chapter 1. The editor uses a separate Vite configuration. Generate its local snapshot with `SCAMMAZE_MAP_EDITOR_WRITE=1 pnpm --filter @scammaze/game exec vitest run src/features/map-editor/snapshot.test.ts`. Use the normal editor without an existing saved draft to check the new default.
- Run `pnpm --filter @scammaze/game exec vitest run src/features/citymap/saigonCentre --maxWorkers=1`, then the wider map and chapter suites, type checks and `pnpm build`.
- See PROGRESS.md and QA.md for current status. Work exclusively on the feature branch. No merge, deployment, paid service or change to the competition project is authorized.

- Verified spatial plan, editor and motion checkpoint `d16a8d323e4ca015443a3c954ca67952f6e90bd2`. See the pre-construction production screenshot in QA.md.

## 14 December recovery

Last verified remote before rebuilding the mesh layers is `16b4f31dbd768696a80328197ee219cb5a41c7d8` on draft PR 26. The old local checkout was absent after reconnection. The proposed later hash 5d6df378 was absent from both the PR history and GitHub's commit lookup. Continue from the actual branch head. The three exact Library inputs were rematerialized outside the repository. The backup hash is unchanged. Current local QA data lives in the sibling directory `centre-work/qa`.

Verified predecessor `24720447831abccd25835623d145dd8709457391`. The live game now mounts the new geometry in `citymap/saigonCentre/mount.ts` through `mountSaigonCity.ts`. The shell, travelling stairs, passenger cabins and suspended gallery share the native camera and animation clock. There is no second renderer. The local /saigon URL in QA.md enters the atrium. Walk up the left lane of the L1 stair looking towards +X. Lift A is west of that stair at (481.1, −21.15) and opens towards +X. Press E to call it, step through, press E again, select with the arrow keys and confirm with Enter.

Verified game checkpoint `ea743dbf3a52c6262f12a492bbf25b5f6db9806d`. The street-to-lift-to-L5 trace, matched camera runs and reproducible browser harness are described in QA.md. The direct 800 × 450 captures document the empty architectural gallery. After fitting the stores, test the complete route again.

Verified browser harness and earlier trace at `c7489993b3e2226669437c77ac2e3f5b49ed8870`. Floor records and SVGs come from `fit.ts`, `programme.ts` and `drawings.test.ts`. Check `access.test.ts` before changing a public route. Activate the physical meshes and matching collision index together.

Verified plan checkpoint `652ac91683ea6d9a64fc87b6ef49a28149c5b9c8`. Runtime assembly starts in `retail.ts`. Change fitting footprints in `fit.ts` and detailed kits in `casework.ts`, `products.ts` or `clothing.ts`. The high-detail surfaces share a per-site mesh library in `assemblies.ts`. The software path selects at most six focused sectors plus those immediately occupied. `retail.test.ts` exercises all sectors in one lettering session. Reproduce the views from the local coordinates in QA.md. Restore the same branch and inspect changes before doing more work.

## 14 December: Lê Lợi to L1

The verified game revision is `e52eed04f0790d9f79023d6f6da50d36b311ebd4`, based on `8b7a532f01df74212fc40d7ccd704a2c035b7fc7`. Check the current head of [Draft PR 26](https://github.com/teehihi/scam-maze-v2/pull/26) and continue forward on the same branch. The approval boundary remains the original 858-operation plan.

See [QA](QA.md#lê-lợi-to-the-l1-displays) for production preview and recording commands. Only the 594-frame walk and the three matching native PNGs from that walk are the final media for this pass. The separate contact run is a collision test. The [route record](evidence/l1-route.json) identifies both runs and the media checksums. The QA-only probe option was added after the film started. The game source and production assets were unchanged.

The B2 dining patch based on `8b7a532` remains separate and unaccepted. Before any later authorized use, run `git apply --check` on the then-current branch and reconcile overlapping changes rather than forcing it. The L4 garden was not part of this pass. Review transitions into nearby stores, repeated upper signage and visitor activity against the dated reference material before accepting the wider mall.
