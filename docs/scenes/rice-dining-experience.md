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
