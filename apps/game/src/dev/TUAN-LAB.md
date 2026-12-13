# Tuấn · Chapter 1 actor lab

Start the V2 checkout with `pnpm dev:game` and open
[the actor lab](http://localhost:5174/tuan-lab.html). This is a developer
fixture, not a new game route, a save editor, or evidence that the full city
plays at its reported frame rate. It reads no saves. Use
[the Chapter 1 lab](http://localhost:5174/chapter-lab.html) for real story
choices, movement, HUD and checkpoints.

- **Hội thoại** follows the real courtyard progression. Choose one of three
  replies in Scene 03, or the paid/unpaid route in Scene 10. Select a line
  to start there. **Chạy chuỗi** plays the remaining branch with the game's
  between-turn gap. Alex’s voice makes Tuấn listen. Changing branch, take,
  language or mode stops the old recording. The VI/EN toggle picks that
  exact recording; missing turns show **CHỈ PHỤ ĐỀ**, never a substituted
  voice. Network or playback errors stop the sequence and are reported.
- **Khẩu hình** controls the recorded mouth track. Switch off **Cử chỉ đầu**
  to check the lips without authored nods. Pause returns the mouth to rest;
  drag the timeline for a silent inspection of a particular sample.
- **Thử biểu cảm** samples all ten production moods, left/center/right
  gaze and a natural blink. This mode isolates a portrait copy of the same
  loaded GLB, so there are never two writers on the live face. Manual moods
  do not overwrite the gameplay acting cues.
- **Chuyển động** includes listening, scrolling, the call and right earbud,
  page turn, iced coffee, and storage lock. These are selectable cuts, not
  a navigation replay. For the phone swipe seek to 6.7 s; for the key
  close-up seek to 5.45 s. The door follows the same hinge controls even
  on seek. Screen content, secondary movement and easing remain live.
- Compare eye-height, face, hands and wide cameras in daylight or at
  20:12. The real yard and atmosphere use the software light budget and
  deferred probes. The top-right rAF sample is the lab frame cadence, not
  a GPU timer or game performance claim. **Đặt lại phòng thử** stops audio
  and reloads this page from a fresh default state.

From `apps/game`:

```sh
pnpm exec vitest run --maxWorkers=1 tuanLabTakes.test.ts landlordVisemes.test.ts
pnpm exec vite build
node scripts/check-tuan-lab-output.mjs dist
```

The lab has a separate Vite HTML entry outside public assets, guarded by
`import.meta.env.DEV`. The last command checks the actual production output,
not just the build configuration. No production runtime flag or route enables it.

### Iced coffee · seated take

In **Chuyển động** select **Uống cà phê**. Watch the palm and opposed thumb
close on the tapered wall, the tilted straw at 2.34–3.46 s, then the desk
contact at 4.64 s before the fingers open. This lab take uses the existing
CC0 `tea` and `swallow` cues (see `docs/assets/scene06-foley.md`), not
narration. Pausing or seeking is silent. Scrub with the hands and eye-level
cameras to check clearance; the lab does not simulate player interruption.

The mesh sweep in `landlordCourtyard.test.ts` samples the shipped skinned
actor at 60 Hz. Grip band, hand-to-table, ledger and cup constraints are
geometric regressions, not substitutes for watching the animation.
