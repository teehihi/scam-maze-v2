# Living Saigon

Production work for the existing Chapter 1 exterior and the shared Saigon world. The owner selected `main` as the base. The matched baseline is `fbc99a94cdda1156252861261834654ec89c2810`. Earlier exploratory captures at `5ac9c4e` predate the Bình Tây stall changes.

## Integration record

- The calendar and light model use Saigon civil time and map east along +X. The Chapter 1 story starts on day 258 of a non-leap reference year with seed 7054. Recent rain can be reconstructed after a save restore without new persisted fields.
- Solar direction, storm onset, wet-season frequency, recovery across midnight and street illumination have focused Vitest coverage. The working integration passed 13 tests across `saigonClimate`, `saigonLightBalance` and `streetIrradiance`.
- The next checks are shader compilation on the installed software backends, matched street views, a continuous weather sequence, full production entry and a controlled frame comparison. Real GPU frame rates remain unmeasured.
