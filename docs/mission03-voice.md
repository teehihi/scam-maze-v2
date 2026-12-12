# Mission 03 — V6 voice integration

Source: Thiên’s bilingual V6 screenplay and `newVoice2.zip`. The previous “362 planned” tally omitted the new three-line scene 05 renter call in **both** languages. V6 contains 184 spoken IDs and expects 368 recordings. The imported 314 recordings decode successfully, match a named V6 ID and contain distinct PCM within each locale. New files have recording metadata removed without altering any of their decoded samples. The 62 unchanged recordings from the early scenes are preserved byte-for-byte. No archive clutter, replacement voices, or metadata is shipped.

| Locale | Valid clips | Missing |
| --- | ---: | --- |
| Vietnamese | 181 | 3 renter recordings: `m03.s05.renter.01–03` |
| English | 133 | 22 Alex + 26 Super Cub driver + 3 renter = 51 |

- Alex English: `m02.s00.alex.01–08`, `m02.s01.alex.01–02`, `m02.s02.alex.01–04`, `m03.s03.alex.01–06`, `m03.s05.alex.01–02`.
- Driver English: `m03.s09.driver.01–26`.
- Prospective landlord: scene 07’s seven recordings **are** in the ZIP in both languages; they are not substitutes for scene 05. Scene 05’s three renter takes are absent from the ZIP.
- Text messages and the explicit conditional subtitle-only variants do not count as recorded lines. Harvested voice assets for scenes beyond the implemented story are staged for use, not evidence those scenes play.

The runtime picks the requested locale's own recording. Missing English never plays Vietnamese; the optional Vietnamese→English fallback remains opt-in. If neither eligible clip exists, the caller plays no audio. Prepared ID/text slots remain available without changing dialogue control logic.

Reimport: `python scripts/asset-build/import-mission03-voice.py screenplay.docx newVoice2.zip`. The generator rejects unknown IDs, duplicates, undecodable/empty clips and any decoded changes caused by metadata stripping.
