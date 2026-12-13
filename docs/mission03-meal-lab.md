# Scene 06 · low-memory interaction lab

Start the V2 development server with `pnpm dev:game`. Open
[the meal lab](http://localhost:5174/chapter-meal-lab.html) and press **E**
once per mouthful. Held keys are ignored. **G** lifts the glass for a sip of free iced
tea while the vendor prepares the dish, or between bites. It is temporarily
unavailable as the tray arrives. A sip never consumes a mouthful, changes the bill
or interrupts a bite. Alex must put the glass down before paying or eating.
Once served, **hold H** or hold the fish-sauce button to lift the existing
porcelain bowl. Release to stop and set it back down. It is optional before
or between bites. The 20 ml serving runs out over 2.8 seconds of flow.
A short reach cancelled before the first drop pours nothing. Leaving the
table, switching apps or losing focus stops the pour. **B** pays for the current order,
including a partially eaten meal. Walking input releases the seat without
purchasing another meal. **E** lets Alex sit again.

- [Approach the counter](http://localhost:5174/chapter-meal-lab.html?start=approach):
  hear the call from the street, then click **Approach** / **Lại gần** while
  she speaks. The near invitation starts only after that recording and its
  pause. **X** declines immediately without opening the menu; **E** opens it.
- [Order from the menu](http://localhost:5174/chapter-meal-lab.html?start=order):
  wait through the recorded dialogue, then follow the on-screen controls. Use
  **1**–**4** to choose a dish. Prices are visible while the vendor reads the
  menu, but choices unlock only after her final beat. Playback blocked by the browser? Click the page
  and select **Reset**. Missing/blocked audio is marked as subtitles only.
- [Start before service](http://localhost:5174/chapter-meal-lab.html?start=serve&dish=chicken)
- [Other stool, three bites left](http://localhost:5174/chapter-meal-lab.html?seat=2&dish=braised&bites=3&lang=en)
- [Finish and settle](http://localhost:5174/chapter-meal-lab.html?dish=egg&bites=5)

The unlisted HTML entry imports only in development. It mounts the actual
RiceCounter, chapter store, service logic, GLBs and sounds with an isolated
Three.js lighting rig on the game's Q10 apron. It does not instantiate the
street, crowd, full collision world, phone, or production renderer. Add `?lite` to disable MSAA and dynamic shadows in this lab only
on software renderers. Viewport key badges reflect real keydown events. The FPS readout is a local 30-frame
window, not a full-world benchmark.

**Save → Exit → Continue** encodes then replays accepted chapter actions in
a lab-only sessionStorage slot. A spoonful counts at swallow, never at pickup.
A save before swallow restores the food. Each ml of fish sauce is recorded
against the number of bites already eaten. A held pour follows a curved
sweep across the remaining rows. Release and pour again to continue the
track; eating re-routes it around the exposed plate. Continue rebuilds the
same fading amber footprints on the rice and the remaining bowl level
without restarting the pour. Older orders start with a full bowl. If Alex saves during an order or the
server's recorded offer, Continue starts the unfinished line again from the
beginning; completed lines do not repeat. The next interaction opens after
that exchange finishes. Older saves still restore their dish and progress
without retroactively replaying the conversation. This is not a menu Continue
test, and it does not access player saves. Verify normal progression separately
in Chapter 1.

The tray can arrive without a visible seller if her approved character asset
is unavailable. This fallback verifies food, original recorded lines, timing
and payment, **not** merchant acting or a server handoff. The glass stays on
the table across handoff, outside the tray path on either seat.
