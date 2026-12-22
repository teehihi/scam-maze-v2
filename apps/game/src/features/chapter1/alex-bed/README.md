# Alex in Chapter 1, Room 607

This checkout has a local opt-in assembly for an unapproved, fictional adult Alex.
Start in `apps/game` after installing the workspace lockfile.

```sh
pnpm exec vite --config vite.alex-room.config.ts --host 127.0.0.1
```

1. Open the printed root address. Choose New Game, let the opening voice finish and enter the room, or use Continue from a normal in-room save. Use the existing movement controls. The default view is the normal first-person gameplay camera. **C** alternates frontal and 35° portraits. **V** switches between the review and player cameras. These are camera controls only.
2. Walk to the side of the bed. If in a review view, use **V** for the normal first-person reticle, aim at the duvet, and use **E** to inspect. Wait until the inspection settles and the Radio shortcut disappears, then press **R** (sleep) once. The room can still bind R to the radio during the initial camera transition. The chapter remains in the bed inspection throughout the take. **Q** or the game's Back action cancels. On touch, use the normal stick, look strip and contextual action buttons.
3. After the take the original room handler updates the HUD once. Compare game time before, during and after. For a cancellation, verify that the sleep time jump does not occur and that movement returns. Normal running time continues according to the chapter's own rules.

The default game build does not import this test assembly. Vite selects the chapter layer adapter for the page and the bridge subclass only for the page and the room preloader, in serve mode. No links, saved positions or game events are injected. `AlexChapterHost` forwards the original layer and extends its existing `renderExtension`. The production scene, lights, HUD, prompts, ray, entry curtain and story store remain in use. The actor follows resolved room positions. E copies the player's view before Room changes its internal inspection camera. A separate render camera follows the existing inspection clock to a fixed three-quarter view. The bedside take holds its opening frame while the room offers care actions. R starts the take without a second camera move. The shot stays on the actor through the last rendered pose and eases back as the room leaves inspection. Early Back reverses from the last presented position. The player and the gameplay ray stay under the room's control.

The opt-in jeans view uses Tee’s fitted walk. The player’s resolved position
supplies all travel. Only Alex’s fingers receive the relaxed
pose. The pose releases before inspection, bed playback and return to the player
camera. For a controlled comparison, open
[the standalone rehearsal](http://localhost:5174/dev/alex-bed/?lang=vi&walk=hands) on the printed port.

## Contract for the room owner

- Mount a single gate with the loaded presenter. `begin({onDone, onSkip, onCancel})` accepts only when the actor is ready and an inspection is active. No requests are queued. If it returns false for an unavailable actor, close the inspection without granting sleep, let the player retry and keep the game playable. Ignore duplicate input while pending.
- The opt-in test bridge defers the exact original bed R key. It checks the live Room action list first. It returns false from `onInspectKey` to keep `Engine.inspectAction` from closing the pose early. Only the winning Done or Skip callback forwards the original key to the existing Room handler. The room revalidates its guards. Exiting inspection or losing the actor cancels. Other care actions keep their original paths.
- In a permanent assembly, the room owner can call the gate in `room/RoomChapterLayer.tsx`, inside `onInspectKey`, immediately after `roomCareKey` resolves bed/sleep. Route both completion callbacks to the same guarded room-owned action and release with `bridge.commands?.closeInspect()`. A cancel, render error or abandoned room releases without a sleep action. Use `gate.skip()` from the room owner's Skip control and `gate.cancel()` for Back, scene change and disposal. Do not install both this test bridge and a second gate around the same key.
- Actor code owns no clock, save, story decisions, HUD, player movement, fatigue or collision handling. The two wardrobe meshes and all 53 joints share the same source as the [asset notes](../../../../dev/alex-bed/SOURCES.md).

For focused checks from `apps/game` run `pnpm exec vitest run src/features/chapter1/alex-bed --maxWorkers=1`. These tests do not replace an in-game interaction check.
