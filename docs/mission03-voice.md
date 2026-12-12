# Mission 03 bilingual voice checklist

The V4 script gives 51 line IDs for scenes 00–03. The archive contains 31 English and 31 Vietnamese recordings, all for NPCs. All 62 match the script by name, decode successfully and have distinct PCM audio. Only the MP3s are included. Archive metadata and a private recorder identifier were excluded. The compressed audio frames and decoded samples are unchanged.

| Scene | NPC lines per language | Alex subtitles per language | Cue |
| --- | ---: | ---: | --- |
| 00 · Interview | 9 | 8 | Three questions in any order, then the notes check |
| 01 · Around the market | 4 | 2 | `m02.s01.coba.04` is the optional call if Alex strays |
| 02 · Fish stall | 12 | 4 | Mission 02 ends after `m02.s02.coba.04` |
| 03 · The room | 6 | 6 | Extension uses `m03.s03.landlord.05`. Both other choices use `m03.s03.landlord.06`. Mission 03 stays open upstairs. |

## Interview crosswalk

The original question IDs identify topics. Each V4 exchange uses four distinct line IDs for the new subtitles and audio.

| Existing topic ID | V4 stems under `m02.s00.` in playback order |
| --- | --- |
| `m02.coba.interview.transfer_check` | `alex.02`, `coba.03`, `alex.03`, `coba.04` |
| `m02.coba.interview.process` | `alex.04`, `coba.05`, `alex.05`, `coba.06` |
| `m02.coba.interview.exception` | `alex.06`, `coba.07`, `alex.07`, `coba.08` |

## Missing Alex recordings

Each of these 20 filenames is missing in both `en` and `vi` (40 files total). The game displays the corresponding [V4 subtitles](../apps/game/src/game/narrative/chapter1/mission03Lines.ts) without requesting audio or waiting for playback.

| Scene | Filename | Cue |
| --- | --- | --- |
| 00 | `m02.s00.alex.01.mp3` | Opening |
| 00 | `m02.s00.alex.02.mp3` | Bank transfer |
| 00 | `m02.s00.alex.03.mp3` | Sender name |
| 00 | `m02.s00.alex.04.mp3` | Pending transfer |
| 00 | `m02.s00.alex.05.mp3` | Handing over goods |
| 00 | `m02.s00.alex.06.mp3` | Missing transfer |
| 00 | `m02.s00.alex.07.mp3` | Follow-up |
| 00 | `m02.s00.alex.08.mp3` | Notes check |
| 01 | `m02.s01.alex.01.mp3` | Thesis |
| 01 | `m02.s01.alex.02.mp3` | Accept invitation |
| 02 | `m02.s02.alex.01.mp3` | University |
| 02 | `m02.s02.alex.02.mp3` | Payment timing |
| 02 | `m02.s02.alex.03.mp3` | Thank the vendor |
| 02 | `m02.s02.alex.04.mp3` | Goodbye |
| 03 | `m03.s03.alex.01.mp3` | Return home |
| 03 | `m03.s03.alex.02.mp3` | Moving out |
| 03 | `m03.s03.alex.03.mp3` | No new room yet |
| 03 | `m03.s03.alex.04.mp3` | Ask for a few extra days |
| 03 | `m03.s03.alex.05.mp3` | Look online tonight |
| 03 | `m03.s03.alex.06.mp3` | Decide later |

## Delivered NPC recordings

The filenames below are unchanged in `apps/game/public/audio/mission02/{en,vi}/lines/`. The [voice lookup](../apps/game/src/features/chapter1/voice/mission02Voice.ts) uses each filename without its extension as the voice ID. Durations are based on decoded samples and rounded to milliseconds.

| Filename | English (s) | Vietnamese (s) |
| --- | ---: | ---: |
| `m02.s00.coba.01.mp3` | 4.989 | 6.191 |
| `m02.s00.coba.02.mp3` | 5.486 | 4.441 |
| `m02.s00.coba.03.mp3` | 6.531 | 6.922 |
| `m02.s00.coba.04.mp3` | 6.609 | 5.956 |
| `m02.s00.coba.05.mp3` | 7.314 | 6.687 |
| `m02.s00.coba.06.mp3` | 6.191 | 6.687 |
| `m02.s00.coba.07.mp3` | 9.639 | 10.109 |
| `m02.s00.coba.08.mp3` | 13.244 | 14.211 |
| `m02.s00.coba.09.mp3` | 2.508 | 2.038 |
| `m02.s01.coba.01.mp3` | 1.567 | 1.646 |
| `m02.s01.coba.02.mp3` | 7.393 | 6.844 |
| `m02.s01.coba.03.mp3` | 3.161 | 2.847 |
| `m02.s01.coba.04.mp3` | 1.489 | 1.306 |
| `m02.s02.fish_vendor.01.mp3` | 4.911 | 4.833 |
| `m02.s02.coba.01.mp3` | 3.004 | 2.586 |
| `m02.s02.fish_vendor.02.mp3` | 4.127 | 5.486 |
| `m02.s02.coba.02.mp3` | 7.158 | 8.046 |
| `m02.s02.fish_vendor.03.mp3` | 3.239 | 3.082 |
| `m02.s02.fish_vendor.04.mp3` | 4.676 | 6.191 |
| `m02.s02.fish_vendor.05.mp3` | 11.154 | 9.482 |
| `m02.s02.delivery.01.mp3` | 3.709 | 3.051 |
| `m02.s02.fish_vendor.06.mp3` | 3.318 | 3.866 |
| `m02.s02.fish_vendor.07.mp3` | 3.631 | 3.631 |
| `m02.s02.coba.03.mp3` | 7.079 | 7.314 |
| `m02.s02.coba.04.mp3` | 1.881 | 2.273 |
| `m03.s03.landlord.01.mp3` | 2.351 | 2.351 |
| `m03.s03.landlord.02.mp3` | 5.878 | 6.348 |
| `m03.s03.landlord.03.mp3` | 6.191 | 6.034 |
| `m03.s03.landlord.04.mp3` | 3.553 | 3.474 |
| `m03.s03.landlord.05.mp3` | 4.598 | 4.519 |
| `m03.s03.landlord.06.mp3` | 3.004 | 2.586 |
