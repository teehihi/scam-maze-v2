# S06 • Dining experience and tableware

Follow-up to the living-counter #25 work, on `feat/v2-rice-dining-experience` in
SCAMMAZE V2 only. This keeps the four menu assets, the existing hand animations,
Hạnh's existing service rig and all Chapter 1 dialogue. Design references are
[Ba Ghiền's dining space and table photographs](https://vnexpress.net/tiem-com-tam-michelin-duy-nhat-o-tp-hcm-4803887.html)
and the [inox caddy construction reference](https://siphukiennoithat.com/ong-dua-muong-de-ban-co-nap-day-inox-sus-304-tt-051/).
No reference images or brand marks are used as textures.

- The existing menu charges once when the dish is selected. The lightweight
  dining prompts show E (eat), G (tea), H (hold to pour) and F (finish), only
  while available. The dining HUD does not show a heading, price, bar, or
  sauce volume. Input or warm-up locks still apply to the same physical hand.
- `prepaid` identifies a new checkout without changing the meaning of the older
  `paid` story/exit flag. `finish` can be used early and does not debit cash.
  Old replay actions with end-of-meal payment still produce exactly the
  original debit; an interrupted old meal that has no payment in its ledger is
  never retroactively charged on Finish. The historical reducer action remains
  for replay only. The new menu never uses it.
- Sauce continues to use the one physical dipping bowl and existing squeeze-free
  pour. Tea commits a finite sip at the mouth and lowers the liquid and ice;
  either write survives Continue. Writes are monotonic and belong to the order ID.
- A finished order retains the real tray and eaten geometry until Hạnh returns.
  The controller waits until current hot work is safe to leave, preserves the
  standing player's access, takes the glass before lifting the original tray,
  and moves the tray and both grips together to the used-tray return shelf.
  `clear` commits only after reaching the shelf. Resuming a pending cleanup
  rebuilds one tray, not a second meal. NPC absence defers physical pickup.
- Fixed tabletop objects are regenerated as original game geometry: an open,
  perforated double-wall inox caddy with a rolled rim, small material-batched
  utensils, a plastic tissue box with an extraction slot and folded paper,
  three locally styled squeezers with original fictitious labels, and brushed
  table steel. They are separate from the tray and hidden at distance.
- The shared cup and bowls, spoon, chopsticks, food portions, and table/bench
  structure retain their existing, measured geometry. This pass is not a
  redesign of the food meshes or a live Chapter 1 story rewrite.

Dev QA: `/chapter-meal-lab.html?start=order&photo=1&lite=1&shade=1` opens the
isolated Scene 06 with the same React controls, action store, meal assets and
merchant/hand motion as the playable scene. The diagnostic camera in this
fixture is not part of the production bundle or an end-to-end Chapter 1 run.

## Checks and evidence

- 94 focused tests cover live-menu state, the old and new save ledgers,
  one-bite/early exit, tray and glass attachment, utensil clearance and the
  real through-holes in the caddy geometry.
- The recorded S06 runtime accepted one purchase: 2,500,000₫ → 2,465,000₫,
  exactly one rice transaction; 3 ml released to the rice, one bite and one
  sip; Finish did not debit; the same tray and glass were removed at the
  end of Hạnh's return. Fixed tableware remained on the tabletop.
- The footage was captured with the dev fixture and compressed in time
  between sampled frames. It is silent, not footage of a continuous story
  playthrough. PNGs are fresh game captures, not concept images. Bottle
  and caddy detail screenshots come from the later material polish.
- Cleanup correction: the glass now lands inside the tray rim, with the
  base on the recessed steel rather than above the lip. The wrist blends
  in for pickup and out after setdown; the same glass then moves rigidly
  with the tray. An actual-GLB ray test checks the centre and 12 points
  around the foot against the steel and the ceramic plate.
- Dining HUD only prompts available actions. Eating, swallowing, sipping,
  delivery and returning the bowl are shown through animation without text.
  While the pour control is held, only its keycap highlights.
