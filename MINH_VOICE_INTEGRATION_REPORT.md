# Minh Voice Integration & Gameplay Validation

## Summary

- Integrated 22 English and 22 Vietnamese recordings as stable Mission 02 voice assets under `apps/game/public/audio/mission02/{en,vi}/lines/`.
- Added contextual Minh opening, response, follow-up, security, interview and goodbye voice IDs. Kept the four original Minh clips (`minh.setup.0`, `minh.m02_route.0`, `minh.m02_coba.0`, `minh.leave.0`) in place and mapped as before.
- The existing single-line playback path resolves these IDs to locale-specific files. Missing audio still degrades to subtitles. Dialogue state tests cover timing gates for the interview, suspicious email, account compromise, backup reminder and interview outcomes.
- Subtitle text is displayed with the active dialogue and changes with its line key. Playback continues to use the existing single foreground voice controller, which stops/replaces the active line on a new voice ID.

## Validation

- Final `pnpm build` — passed for shared types, landing and game.
- Full `pnpm test` after the localization fix — 484 test files passed, 1 skipped; 3,401 tests passed, 1 skipped.
- Focused validation after the localization fix — 5 test files passed, 94 tests passed (includes Minh dialogue/mapping/playback and `mission01.test.ts`).
- The first full run exposed a missing Vietnamese label for the newly recorded return choice. Added the label, confirmed the affected test in the focused run, then reran the full suite successfully.
- Asset validation — 44 source MP3s and their 44 locale-specific game copies are present; mapping/file tests passed.
- A local Whisper base-model transcription pass was used to compare the clips with their intended topics. This is machine-assisted triage, not human listening or a reliable word-for-word transcript. Several Vietnamese proper nouns and phrases were unclear to the model, so exact spoken/subtitle correspondence still needs a native-speaker listening pass.
- The local dev game was started at `http://127.0.0.1:5174/` and opened in Brave; its 3D main menu reached “READY / 100%”. Interactive browser playthrough for all state branches was not performed. Automated scenario tests exercise the branch conditions; runtime audio perception was not manually confirmed.

## Recording map

“Automated” means the file exists, the stable voice ID resolves to the intended asset, and mapping tests cover the locale path. “Human audio review pending” means the actual recording has not been certified word for word against the displayed line.

| # | Source recording | Game asset | Locale | Voice ID | Intended dialogue/context | Verification |
|---:|---|---|---|---|---|---|
| 01 | `MINH_01_EN.mp3` | `en/lines/minh_01.mp3` | EN | `m02.minh.proximity.first` | First nearby café callout | Automated; human audio review pending |
| 01 | `MINH_01_VI.mp3` | `vi/lines/minh_01.mp3` | VI | `m02.minh.proximity.first` | First nearby café callout | Automated; ASR unclear; human audio review pending |
| 02 | `MINH_02_EN.mp3` | `en/lines/minh_02.mp3` | EN | `m02.minh.interview.reminder` | Known Cô Ba appointment and Section 3.3 reminder | Automated; human audio review pending |
| 02 | `MINH_02_VI.mp3` | `vi/lines/minh_02.mp3` | VI | `m02.minh.interview.reminder` | Known Cô Ba appointment and Section 3.3 reminder | Automated; ASR topic match; human audio review pending |
| 03 | `MINH_03_EN.mp3` | `en/lines/minh_03.mp3` | EN | `m02.minh.thesis.flow` | Focus and fatigue advice | Automated; human audio review pending |
| 03 | `MINH_03_VI.mp3` | `vi/lines/minh_03.mp3` | VI | `m02.minh.thesis.flow` | Focus and fatigue advice | Automated; ASR topic match; human audio review pending |
| 04 | `MINH_04_EN.mp3` | `en/lines/minh_04.mp3` | EN | `m02.minh.email.warning` | Suspicious clearance email warning | Automated; human audio review pending |
| 04 | `MINH_04_VI.mp3` | `vi/lines/minh_04.mp3` | VI | `m02.minh.email.warning` | Suspicious clearance email warning | Automated; ASR topic match; human audio review pending |
| 05 | `MINH_05_EN.mp3` | `en/lines/minh_05.mp3` | EN | `m02.minh.thesis.encouragement` | Thesis progress encouragement | Automated; human audio review pending |
| 05 | `MINH_05_VI.mp3` | `vi/lines/minh_05.mp3` | VI | `m02.minh.thesis.encouragement` | Thesis progress encouragement | Automated; ASR topic match; human audio review pending |
| 06 | `MINH_06_EN.mp3` | `en/lines/minh_06.mp3` | EN | `m02.minh.after-call` | Post-call offer to plan route or questions | Automated; human audio review pending |
| 06 | `MINH_06_VI.mp3` | `vi/lines/minh_06.mp3` | VI | `m02.minh.after-call` | Post-call offer to plan route or questions | Automated; ASR topic match; human audio review pending |
| 07 | `MINH_07_EN.mp3` | `en/lines/minh_07.mp3` | EN | `m02.minh.account.status` | Check account security and password change | Automated; human audio review pending |
| 07 | `MINH_07_VI.mp3` | `vi/lines/minh_07.mp3` | VI | `m02.minh.account.status` | Check account security and password change | Automated; ASR topic match; human audio review pending |
| 08 | `MINH_08_EN.mp3` | `en/lines/minh_08.mp3` | EN | `m02.minh.backup.reminder` | Offer backup copy of Chapter 3 | Automated; human audio review pending |
| 08 | `MINH_08_VI.mp3` | `vi/lines/minh_08.mp3` | VI | `m02.minh.backup.reminder` | Offer backup copy of Chapter 3 | Automated; ASR topic match; human audio review pending |
| 09 | `MINH_09_EN.mp3` | `en/lines/minh_09.mp3` | EN | `m02.minh.route.follow-up` | Bus 06 and market office directions | Automated; human audio review pending |
| 09 | `MINH_09_VI.mp3` | `vi/lines/minh_09.mp3` | VI | `m02.minh.route.follow-up` | Bus 06 and market office directions | Automated; ASR topic match; human audio review pending |
| 10 | `MINH_10_EN.mp3` | `en/lines/minh_10.mp3` | EN | `m02.minh.receipt.follow-up` | Ask Cô Ba about fake receipts and take notes | Automated; human audio review pending |
| 10 | `MINH_10_VI.mp3` | `vi/lines/minh_10.mp3` | VI | `m02.minh.receipt.follow-up` | Ask Cô Ba about fake receipts and take notes | Automated; ASR topic match; human audio review pending |
| 11 | `MINH_11_EN.mp3` | `en/lines/minh_11.mp3` | EN | `m02.minh.thesis.check-in` | Repeated-visit thesis check-in | Automated; human audio review pending |
| 11 | `MINH_11_VI.mp3` | `vi/lines/minh_11.mp3` | VI | `m02.minh.thesis.check-in` | Repeated-visit thesis check-in | Automated; ASR topic match; human audio review pending |
| 12 | `MINH_12_EN.mp3` | `en/lines/minh_12.mp3` | EN | `m02.minh.email.follow-up` | Check the real UEH portal; leave email link alone | Automated; human audio review pending |
| 12 | `MINH_12_VI.mp3` | `vi/lines/minh_12.mp3` | VI | `m02.minh.email.follow-up` | Check the real UEH portal; leave email link alone | Automated; ASR topic match; human audio review pending |
| 13 | `MINH_13_EN.mp3` | `en/lines/minh_13.mp3` | EN | `m02.minh.proximity.repeat` | Repeated nearby callout | Automated; human audio review pending |
| 13 | `MINH_13_VI.mp3` | `vi/lines/minh_13.mp3` | VI | `m02.minh.proximity.repeat` | Repeated nearby callout | Automated; human audio review pending |
| 14 | `MINH_14_EN.mp3` | `en/lines/minh_14.mp3` | EN | `m02.minh.account.breach` | Active compromise alert; credential exposure | Automated; human audio review pending |
| 14 | `MINH_14_VI.mp3` | `vi/lines/minh_14.mp3` | VI | `m02.minh.account.breach` | Active compromise alert; credential exposure | Automated; ASR rough; human audio review pending |
| 15 | `MINH_15_EN.mp3` | `en/lines/minh_15.mp3` | EN | `m02.minh.account.containment` | Urgent backup and account containment steps | Automated; human audio review pending |
| 15 | `MINH_15_VI.mp3` | `vi/lines/minh_15.mp3` | VI | `m02.minh.account.containment` | Urgent backup and account containment steps | Automated; ASR rough; human audio review pending |
| 16 | `MINH_16_EN.mp3` | `en/lines/minh_16.mp3` | EN | `m02.minh.backup.reassurance` | Existing backup reassurance and recovery-text caution | Automated; human audio review pending |
| 16 | `MINH_16_VI.mp3` | `vi/lines/minh_16.mp3` | VI | `m02.minh.backup.reassurance` | Existing backup reassurance and recovery-text caution | Automated; ASR rough; human audio review pending |
| 17 | `MINH_17_EN.mp3` | `en/lines/minh_17.mp3` | EN | `m02.minh.training-office` | Contact training office and confirm | Automated; human audio review pending |
| 17 | `MINH_17_VI.mp3` | `vi/lines/minh_17.mp3` | VI | `m02.minh.training-office` | Contact training office and confirm | Automated; ASR rough; human audio review pending |
| 18 | `MINH_18_EN.mp3` | `en/lines/minh_18.mp3` | EN | `m02.minh.account.after-call` | Post-call notice of new device login | Automated; human audio review pending |
| 18 | `MINH_18_VI.mp3` | `vi/lines/minh_18.mp3` | VI | `m02.minh.account.after-call` | Post-call notice of new device login | Automated; ASR rough; human audio review pending |
| 19 | `MINH_19_EN.mp3` | `en/lines/minh_19.mp3` | EN | `m02.minh.conversation.goodbye` | Return-visit goodbye response | Automated; human audio review pending |
| 19 | `MINH_19_VI.mp3` | `vi/lines/minh_19.mp3` | VI | `m02.minh.conversation.goodbye` | Return-visit goodbye response | Automated; ASR topic match; human audio review pending |
| 20 | `MINH_20_EN.mp3` | `en/lines/minh_20.mp3` | EN | `m02.minh.interview.completed` | Completed interview follow-up | Automated; human audio review pending |
| 20 | `MINH_20_VI.mp3` | `vi/lines/minh_20.mp3` | VI | `m02.minh.interview.completed` | Completed interview follow-up | Automated; ASR topic match; human audio review pending |
| 21 | `MINH_21_EN.mp3` | `en/lines/minh_21.mp3` | EN | `m02.minh.street.casual` | First casual thesis greeting | Automated; human audio review pending |
| 21 | `MINH_21_VI.mp3` | `vi/lines/minh_21.mp3` | VI | `m02.minh.street.casual` | First casual thesis greeting | Automated; ASR topic match; human audio review pending |
| 22 | `MINH_22_EN.mp3` | `en/lines/minh_22.mp3` | EN | `m02.minh.interview.recovery` | Missed/rescheduled Cô Ba appointment follow-up | Automated; human audio review pending |
| 22 | `MINH_22_VI.mp3` | `vi/lines/minh_22.mp3` | VI | `m02.minh.interview.recovery` | Missed/rescheduled Cô Ba appointment follow-up | Automated; ASR topic match; human audio review pending |

## Remaining review

Have a fluent Vietnamese speaker and an English reviewer listen to all 44 clips against the displayed subtitles, especially Vietnamese proper nouns and clips 01, 14–18. Confirm each line's wording, speaker identity and cut-off behavior in the running game before treating the recordings as fully content-verified.
