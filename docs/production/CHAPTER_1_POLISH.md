# Chapter 1 · Realism & Gameplay Polish
Status: 13 December 2026, 23:17 ICT. This is a handoff, not a release declaration.

- Repository: `teehihi/scam-maze-v2`; [draft PR #21](https://github.com/teehihi/scam-maze-v2/pull/21), branch `feat/v2-mission03-main-story`.
- Verified PR head before this cycle: [a46055d](https://github.com/teehihi/scam-maze-v2/pull/21/commits/a46055d76415e3a201288a6e1deb83c6a30c4632).
- Never edit the original Kiroween repo, merge, or deploy without approval. Keep already approved assets, scene flow, save IDs and original recordings.

| Workstream | State and evidence |
|---|---|
| Phone / simulated bank | Existing phone shell, Maskbook → Messages → rental call, same incoming screen as Minh, and in-phone simulated deposit flow. Previous checkpoints tested native components and fixtures, including pay once, cancel without debit, scripted replies, and audio. Still needs one continuous real-play verification with current Chapter 1. |
| Chị Hạnh | Approved reference is the woman in the lower-right market collage. Existing Blender controls cover serving paths; there is no accepted character GLB or live binding yet. No substitute NPC should ship. Generate the model first, verify recognizable face/body, then rig and integrate the existing service and genuine voice. |
| Rice counter | Red sloped-glass cart, separate cooker liner/lid and surface texturing shipped at 28c8279; 40 integrated tests plus test TypeScript, captured in the game’s component fixture. The stage-ready lift-off cooker is still not the new owner-supplied inox design. Preserve the current dish assets and menu. |
| Alex meal | Six player-triggered bites, first-person hand, existing sound and saved meal state. Optional, amount-controlled pour using the existing fish-sauce bowl is under implementation. Add a legacy-safe replay of the poured amount; verify the bowl, stream and food without mixing the action with the spoon or tea. |
| Tuấn | Earlier coffee/phone/actor passes remain. Current pass targets idle/table clearance, contact while Alex approaches, and set-down-to-idle; no new drinking animation or identity change. Four-time-of-day skin review remains. |
| Super Cub rider | Two face/steering checkpoints through a46055d. Real Vietnamese excerpts and comparison captured in a renderer fixture, 19 root regressions plus both TypeScript projects. The head is still stylized; a separate human-proportion head study is outstanding. |
| Fish-stall cast | Initial ledger, box and documented original-voice motion shipped. Cô Ba, Cô Sáu and the porter need matched close-player checks, specifically object intersections and distinct listening/speaking. |
| Real Chapter 1 | Earlier tested native Continue preserved room position on a real menu round-trip. No continuous verified playthrough at this head. Known software-renderer host memory pressure outdoors; no need to hide NPCs or claim measured GPU performance. Test focused checkpoints first and track the exact first blocker. |

## Voice recordings
Rechecked the shipped manifest and files for all 184 spoken V6 IDs against both locales: 181 VI and 133 EN recordings are present; no file/manifest mismatches. Missing: 22 Alex EN, 26 Super Cub S09 EN, and renter S05 .01–.03 in each locale. This is a file and mapping audit, not full audible playback. Preserve exact IDs and subtitle fallback; never generate replacement speech. Lists and source in [the V6 voice notes](../mission03-voice.md).

## Verification and evidence
[Chapter lab](../mission03-scene-lab.md) and [meal lab](../mission03-meal-lab.md) are development-only. Match camera, pose, voice and times when comparing a change. Actual source/renderer captures are shared in the project conversation, not represented as a Chapter 1 run. Real engine smoke should use executable player inputs, distinguish isolated fixtures vs full play, and record New Game/Continue, position, save, quest branches, frame time and memory honestly. A build and a focused lab pass are not equivalent to in-game approval.
