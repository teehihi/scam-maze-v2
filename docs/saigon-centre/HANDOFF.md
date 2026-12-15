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

The prior dining handoff was reconciled into `cbd3b3a619e23660327b84b7e4ccd8864f58cb04` on draft PR 26. Do not apply the patch from `8b7a532` again.

## B2 service follow-up

Local branch `local/b2-service` starts at `cbd3b3a`. The code checkpoint is `e059a92eeacf8eb0c59270cd4b7ae39a2a96c2ca`. The subsequent wall test and LA MIE return are in `625be9e` and `8acfc6f45f4634872a8f6a5a64ca9cd17b11b781`. Keep the sequence together when reconciling with the current draft. Dot coordinates remote writes to avoid parallel updates.

- See `saigonCentre/b2Life.ts` for residency, poses and movement. `retail.ts` attaches the group at B2 detail creation. `mount.ts` passes a live occupancy callback to `motion.ts`. Restore validation ignores temporary occupants. The BƠ collection display is in `b2Dining.ts`. The route driver is `apps/game/scripts/qa-saigon-b2.mjs`.
- Use the [B2 service check](QA.md#b2-service-and-seating) to reproduce. The service clips cycle locally. The waiting line does not advance through transactions. The seated rigs gesture and look around without handling utensils. The lift aisle pedestrian follows a measured lane with player yielding. Wider crowd navigation, directional room sound and the other shopping areas are still open.
- Review shoulder and wrist contact at close range, character LOD, frame pacing on hardware, Save/Continue during a live queue, repeated lift return and full-floor continuity before broader acceptance. Preserve the separate L4 work.

## B1 to L2 gallery walk
The gameplay revision is `98209d8077a3d6bc9a508087c648f33a7019403a`. It includes `ada0c0d81c6c0d84a80a888417b9dc8f88ac761a` and `40a679499ff02de309f2875840d26b4c03a2a8a7`. Base the integration on the last B2 service handoff `32a57f8d4fad9e23989e61b2784ce97b68bd8212`. The earlier dining patch is already in the history. Branch `local/saigon-b1-l2` is local to the gallery checkout. The shared destination remains [draft #26](https://github.com/teehihi/scam-maze-v2/pull/26) on `feat/v2-saigon-centre-reconstruction`. The remote head was `cbd3b3a619e23660327b84b7e4ccd8864f58cb04` at the start of this pass.
- Build in a separate checkout of the checkpoint including its QA scripts. Use [these production commands](QA.md#gallery-input-and-menu-restoration). The primary trace begins at ANN and finishes at SEN after lift A and the L1 escalator. For direct L2 inspection use `/saigon?debug=1&hud=0&t=489.95829,-27.96018&ty=6.52&yaw=.0973853&pitch=-.0896&hour=13&weather=clear`.
- The local QA record includes [the walk and two saves](evidence/gallery-route.json) and [matched views](evidence/gallery-profile.json). Only the tests pass input. The profile changes position and time directly. Recheck the timing and memory increase on hardware, inspect the opposite atrium edge from L2, and exercise a progressed story save.
- Sometime released L4 to this same workstream. Its terrace, bookstore, tea service and travel checks follow in separate commits. Retain B2's existing cast and defer character appearance changes.

## Integration from the 15:56 recovery

The common Git ancestor for this handoff is `cbd3b3a619e23660327b84b7e4ccd8864f58cb04` on [draft #26](https://github.com/teehihi/scam-maze-v2/pull/26), `teehihi/scam-maze-v2`, branch `feat/v2-saigon-centre-reconstruction`. The earlier checkpoints from `e059a92` through `2fdf562` in these notes were local to the source checkout. The archive supplied their combined changes and further unfinished work. This integration preserves that content in one line of history based on the draft's actual commit.

The SHA-256 of `SCAMMAZE-L4-1556-recovery.tar.gz` was `8d5067245277fce7cdac79c03bb756365e625ae8557a9d26916570070a557e17`. On a clean private checkout, the 53-file tracked patch passed `git apply --check` before a single application. Three more files from the second archive were checked against the status manifest and restored without overwriting existing paths. They were `qa-saigon-garden.mjs`, `terraceSight.ts` and `terraceSight.test.ts`. The unmodified recovered Git tree was `953280794c7a40fc3963c0d7825b319c0fbf172e`. Neither this archive nor the older B2 patch should be reapplied on top of this integrated work.

For the terrace, see `gardenPlan.ts` (hardscape, clearance and leaves), `terracePortal.ts`, `terraceGarden.ts`, `terraceSight.ts`, `mount.ts`, `finish.frag.glsl`, `teaShop.ts` and `bookShop.ts`. The walk driver in `apps/game/scripts/qa-saigon-gallery.mjs` uses keyboard input, canvas dragging and the live lift menu. `qa-saigon-garden.mjs` contains a short capture and a longer lift-and-return traversal. The separate profile uses direct camera placement for comparison only. See [the terrace checks](QA.md#terrace-recovery-and-walk) for measurements and limitations.

## L4 return through the garden

Keep `2cd6767` and `217112d872d8a0c9f33a648bec23ab8d8d384f18` together over draft #26 head `cbd3b3a619e23660327b84b7e4ccd8864f58cb04`. They include the recovered B2 service, B1 and L2 gallery, L4 garden and the booth fascia correction. The long [garden check](QA.md#l2l4-terrace-round-trip-on-217112d) uses the lift. The subsequent evidence commit adds the return stop and door checks in the driver. Keep L3 changes separate. Work from a checkout of the commit, without reapplying earlier recovery patches.

## 14 December 2026 — L3 sports and family galleries

The remote parent of this work is `d633716d8037615d9eaf66fdbefac807fd25472f` on [draft #26](https://github.com/teehihi/scam-maze-v2/pull/26). Its tree is the same as local `5588361`, including both recovered garden commits and the full terrace return record. The local L3 source checkpoint is `fb23cc7cd6ea53c65d27296e37b8ceaa20d5d119` with tree `d9739537dcc736b20646a86689bac5906781a993`. Match tree IDs when comparing the local bundle with the GitHub commits.

The original handoff already included the SÓNG material patch. Do not reapply it or the withdrawn display experiment. The [L3 test](QA.md#l3-sports-threshold) starts in the public corridor. Use `--mode=family` for the longer route south and east through the department store. The L5 work is tracked separately. The map export, existing B2 service cast and reviewed L1 frontage remain in place.

## 14 December 2026 — dining checkpoint

Use the current draft branch. The reviewed L3 commits, handed-off TSUKI geometry and provisional light-field work are integrated. Do not reapply the 21h patches, the historical dining patch or the old bundle ref. The new L5 plan includes front-adjusted island counters and the service returns. See [the L5 check](QA.md#l5-restaurant-fit-out--14-december-2026) and [visual sources](REFERENCES.md#l5-escalator-landing-and-restaurant-fronts).

The `diningprofile` diagnostic contains fixed views. The `dining` input path starts on L5 and covers part of TSUKI. Neither is evidence of a street-to-roof journey. Keep the subsequent continuous walk, lift and resume results separate. At this checkpoint the priority is the common circulation and wet entrance review, then the public activity layer and full input validation.

## Overnight direct QA handoff · 15 December 2026

Use the newest remote Draft PR #26 on `feat/v2-saigon-centre-reconstruction`; don't reapply the older WIP or any of the L3/L5 bundles over already-integrated changes. The direct check's base was `0c90775600522733c59edacc72585db2acbb975d`. Its tested source tree is `abd17591d7d70d911fc1add66e95097b4315b406`. See [the direct runtime result](QA.md#direct-runtime-verification--1415-december-2026) and [the Slack film](https://app.slack.com/archives/C0CRTBFTXMM/p1797267188580269). Evidence documents what was actually played rather than declaring full mall acceptance.

The next writer should preserve the approved structure, road map and fit-outs and tackle the material/lighting differences visible in the reference-matched images, occupant context and audio, and the required same-machine before/after benchmark. Finish the unverified targeted tests; do not redo passing broad tests without a new reason. ÉTÉ's sample bottle, fictional brand concepts and candidate NYKE mark stay outside production pending review. The 16-section overnight brief supplements the original, not a replacement. Follow the explicit single-writer release in Slack before editing.

The separate L5 tail through TSUKI and the hot-pot restaurant, and the L2 Save/Continue fixture, completed and are recorded under the direct QA results. Do not rerun these solely because the original long film ended at the L5 entrance; do rerun any path or interaction affected by a new change. Remaining high-impact checks: finish lift-to-street on real inputs; tune materials, glass and lighting against matching viewpoints; review NPC and ambient audio; compare on the same GPU/device settings; do not assume any artwork placement beyond the specifically reviewed bay.

## 15 December · Lê Lợi

Something's Codex is the sole writer on `teehihi/scam-maze-v2` → `feat/v2-saigon-centre-reconstruction`, [draft PR #26](https://github.com/teehihi/scam-maze-v2/pull/26). The local source checkpoint is `ce4c636c29a1a5677fdd162b6095fe930564371d`, Git tree `d6dbc9f6af7ea4c2d47421c1e75e542d0127d5d7`. Compare the tree if GitHub assigns a different SHA. Use the branch tip after confirming the tree and review these notes before taking the write lock. Do not replay earlier patches.

The site now passes the corrected city to the mall. The changes are in mountSaigonCity, saigonCentre/{mount,studio,streetProbe,facade}, the three exterior fragment sources and the three qa-saigon-{centre,gallery,mall} drivers. The return driver checks both automatic leaves and the public sidewalk, beyond the similarly named plaza. The [matched image pack](https://vngnntdots.slack.com/files/U0CRT8G52T1/F0CTB6AT4HW/scammaze-le-loi-7-cap.zip) contains raw captures and original run reports. The independent lift and audio results are tracked separately. Do not count camera cuts as traversal. The high cost of looking out at the full city on software remains open.

## 15 December · Lê Lợi canopy checkpoint

The project transferred the single writer role to Sometime for [teehihi/scam-maze-v2 draft PR #26](https://github.com/teehihi/scam-maze-v2/pull/26), branch `feat/v2-saigon-centre-reconstruction`. The previous writer stopped. The isolated checkout started at `f45311b0ff36842c48df6eb1ce24790f179d0cdb`. Its complete 25-file recovery patch passed `git apply --check` there. Do not reapply the bundle to a newer tip.

The first checked source tree `05e2784d69e80bd5fb2cd9701f08579208602338` changes the Lê Lợi canopy, near paving, step light strips, display test and optical QA driver. See the [fixed-camera review and reproduction commands](QA.md#lê-lợi-canopy-and-paving--15-december-2026). Door leaves and door optics, floor datums, site and map data are unchanged. Keep the proposed shop signs and product trials out of the branch until reviewed. Audio, TSUKI seats and lift A to the public sidewalk require separate runtime evidence.

## 15 December · Dining and west gallery

Single interior writer on [draft PR 26](https://github.com/teehihi/scam-maze-v2/pull/26), `teehihi/scam-maze-v2`, `feat/v2-saigon-centre-reconstruction`. The verified predecessor is `b5dfbeb8587ba1696a098fd55b136b52289278f2`. Read the live PR head before resuming. The 23-file L5 checkpoint was applied once after both index and working tree checks. Do not layer older recovery patches over this work.

Use `pnpm --filter @scammaze/game build`, then `pnpm --filter @scammaze/game exec vite preview --host 127.0.0.1 --port 4286` and the [two local routes](QA.md#interior-walks-15-december). The building data, Lê Lợi façade, terrace, signage and plan sheets are unchanged. [Implementation notes](ARCHITECTURE.md#l4-and-l5-player-scale-details) cover the material, seating and audio paths. Keep unapproved identity experiments and raw walkthrough media outside the branch. Review the sound balance on headphones before accepting the mix. The local walks do not certify travel between floors, the exterior exit or Chapter 1 save and resume.

## 15 December · Screened return

The L4 and L5 checkpoint landed in [c8e60a6](https://github.com/teehihi/scam-maze-v2/commit/c8e60a64fd4102b14f87167dd207b19a84c3b74a). The separate WC pass uses the existing plan fixtures in both detail tiers. See [the L1-13 turn](QA.md#public-washroom-turn). Only that room has a gameplay capture. The fittings and materials are original infill based on the public plan envelopes. No photographic match is claimed.
