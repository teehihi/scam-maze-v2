# Scene 06 · Counter foley

Only the short mono edits in `apps/game/public/audio/chapter1/rice/` ship.
These are field recordings, not actor dialogue. No generated speech.
All three source pages identify their recordings as [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
Source previews were trimmed, filtered, level matched, faded and encoded as 32 kHz mono MP3.

| Files | Recording and credit | Source in-points (seconds) |
|---|---|---|
| serve, ceramic-1, ceramic-2 | [Ceramic Plate and Spoon Scratching While Eating](https://freesound.org/people/bilal.techie/sounds/799630/) · bilal.techie | 3.815, 2.66, 1.22 |
| chew-1, chew-2 | [Eating Sound Effects (Chomp, Bite, Chewing)](https://freesound.org/people/BorzSounds/sounds/843304/) · BorzSounds | 4.96, 10.14 |
| swallow, tea | [Drink Sip and Swallow](https://freesound.org/people/OwlStorm/sounds/320139/) · OwlStorm / Ashe Kirk | 1.605, .075 |

Playback is opt-in with game effects volume. The restaurant triggers each cue on the same animation clock as the corresponding physical action.

The optional fish-sauce pour uses a quiet foley edit of the same licensed
OwlStorm tea recording (not a new recording of fish sauce): bandpass
830–7200 Hz, reversed and forward liquid fragments, tempo 1/.89/.8/.95
with 70 ms crossfades. Releasing the control stops the clip; set-down
reuses the existing ceramic recording.
