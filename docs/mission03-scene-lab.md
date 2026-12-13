# Chapter 1 development scene lab

From the V2 checkout, start `pnpm dev:game` and open
[http://localhost:5174/chapter-lab.html](http://localhost:5174/chapter-lab.html).
Choose a scene and press **Open scene**. **F2** releases the mouse and opens the
lab controls. **Reset scene** restarts the fixture; it does not reload a player save.

The lab mounts the same playable Room 6.07 and Saigon world as Chapter 1. Use
the ordinary movement and interaction keys. English/Vietnamese, original
recordings, dialogue options, the canonical time of day and the first-person
camera remain the game's own. The plate fixture can begin before the order or
after 0, 3 or 6 bites for each menu dish. Select the paid-deposit branch to
inspect its consequences. Optional noon and night overrides are for light
comparisons; prefer **Story time** for gameplay gates and story scheduling.
The optional browser FPS/p95 frame interval readout is not a CPU/GPU profiler.

For Scene 07, let the rental call finish and open the deposit request in
Messages. Review the simulated beneficiary in Bank using the same review,
authorization and receipt screens as the coffee stand. Cancel before final
authorization to return to Messages without a debit. At 20:00 the request is
no longer valid, including any authorization screen already open. No real
account, credentials or payment service is used.

For Scene 06, the lighter [meal interaction lab](http://localhost:5174/chapter-meal-lab.html)
runs the same serving, spoon and chapter save logic without loading the city.
See [controls and save replay](mission03-meal-lab.md). Its replay tests the
chapter state, not Continue from the main menu.

For the Tuấn rig, the separate [actor lab](http://localhost:5174/tuan-lab.html)
replays original S03 and S10 voice, previews authored expressions, gaze, blink
and key work, and compares daytime with the real courtyard night-light preset.
See the [actor lab controls](../apps/game/src/dev/TUAN-LAB.md). Its frame counter
describes the fixture only.

The development-only entry is not imported by the menu or any production entry
point. The production build also checks the emitted HTML, JavaScript and CSS
for all three lab entry points. The chapter lab does not read or write the user's
save slot. Its starting shortcuts cannot validate a continuous playthrough or
production Continue. Most seeds replay real accepted story actions; physical
travel between test checkpoints is intentionally skipped. No actor parameter
override is added to the shipped game.
