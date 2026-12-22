# Chapter 1 movement and street spacing

## Requirements

- Count Alex's voluntary, grounded travel after collision resolution. Running costs more than walking. Blocked movement, camera motion, overlays, vehicles, scripted motion and checkpoint placement do not count.
- Reuse the 0–100 fatigue resource. Keep thesis, missed sleep and REST rules, old saves and the existing HUD. Signal the transition to needing rest once, allow walking and a limited breather, and require a lower fatigue value to resume running.
- Moving pedestrians must avoid Alex and each other. Seated people, conversations, staff and authored scenes retain their positions. A blocked walker can yield, pass or turn back.

## Design

Use the room and street movement steps as the distance source. Accumulate small steps outside the chapter log, then commit whole fatigue changes through validated replayable actions. Expose a read-only running gate and a rest-needed transition to the chapter host. Restoration initializes the current state silently.

Use the chapter store for the movement gate and the HUD. Walking 80 metres or running 32 metres adds one point. At 70, running stops and the existing room notice can appear once when the notification area is free. Mild tiredness can still suggest a meal. After six seconds at rest, one standing break recovers up to five points. Running resumes at 65 or below. A committed REST replenishes the break. A guest checkpoint replays the whole points and the recovery state without repeating the notice.

Street walkers use the existing traffic routes, crosswalk corridors, body radii and obstacle index. Test each proposed step against nearby people and Alex before committing it. Allow a pre-existing overlap to open up. Prefer a consistent passing side and use bounded route recovery where the path is too narrow. The movement of one walker cannot write to another body.

## Verification tasks

Exercise frame-rate equivalence, obstructions, blocked modes, recovery, replay and existing care rules. Simulate head-on walkers, groups, tight corners, Alex and fixed bodies. Check the playable entry separately from lab fixtures, then run the workspace build. Exercise guest New Game, Save, Continue and the restored room pose. Confirm that a bed scene can finish or skip only once, cancellation never spends a night, and skipping the walk home cannot advance the day.
