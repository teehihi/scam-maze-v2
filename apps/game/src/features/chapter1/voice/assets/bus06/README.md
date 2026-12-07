# Bus 06 conductor voice

Place the recorded MP3 files in `vi/` or `en/` here. The game automatically bundles the supplied locales. Do not add empty audio placeholders. Subtitles and facial motion work without recordings.

- `conductor.ask.mp3`: “Em ơi, cho chị xin tiền vé nha. Bảy ngàn.”
- `conductor.paid.mp3`: “Rồi, chị gửi vé nè. Cảm ơn em nha.” Aim for no more than 2.5 seconds for the handoff.
- `conductor.short.mp3`: “Em coi lại giùm chị nha, vé bảy ngàn lận.”

Keep voices dry and cut leading/trailing silence. Playback follows the existing dialogue audio settings and channel. The face cycles between three visemes using the recorded playback clock when available, or subtitle cue timing otherwise. This is not phoneme alignment.
