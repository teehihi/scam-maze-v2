<p align="center">
  <img src="docs/assets/readme/scammaze.webp" width="100%" alt="SCAMMAZE — Chapter 01 · 72 Giờ Cuối, aboard Bus 06 in Sài Gòn at dusk" />
</p>

<p align="center">
  <a href="https://scammaze-fcaj-demo.vercel.app/"><img src="docs/assets/readme/play.png" width="276" alt="Play in browser — SCAMMAZE FCAJ demo" /></a>
</p>

<p align="center">
  <img src="docs/assets/readme/field-tags.svg" width="350" alt="First-person 3D · Vietnamese and English · Web" />
</p>

<p align="center"><strong>You have 72 hours to finish your thesis in Sài Gòn, and someone wants your rent money.</strong></p>

<p align="center">
  <a href="https://youtu.be/WQ8hq6CO2jk?si=mkNhyFFkc0daiHAV"><strong>Gameplay Showcase on YouTube</strong></a><br />
  <em>Recorded for Kiroween 2026. The current FCAJ demo differs from the video.</em>
</p>

## Field guide

[Story](#story) · [Gallery](#gallery) · [Controls](#controls) · [Cloud Save](#cloud-save) · [Setup](#getting-started) · [Credits](#credits-and-license)

Choose **New Game** to play as a guest in English or Vietnamese. For the best experience, use a desktop browser with WebGL 2, a keyboard and a mouse.

## Story

**Chapter 1 · Last Submission: 72 Giờ Cuối**

You’re Alex, a student investigating scams in a fictional Sài Gòn. On Wednesday, you ask a market trader how she spots a fake transfer receipt. On Thursday, someone asks you to send money.

### 01 · The Missing Access

It’s Tuesday at 17:00. Walk over to the laptop in your room and type two sentences of your draft. An email claims an unpaid fee has locked you out of the submission system. What does the bookmarked student portal say?

![Alex checks the phone at home with the first thesis task on screen](docs/assets/gameplay/fcaj-phone.jpg)

### 02 · The Ride

Cô Ba expects you at Bình Tây Market on Wednesday at 11:30. Compare the Bus 06 fare with a driver’s offer and check the meeting point in your notes. Ask Cô Ba what she checks before handing over the goods. Her answer fills the gap in Section 3.3 of your thesis.

![The road to Chợ Lớn seen from Bus 06 at dusk](docs/assets/gameplay/chapter1-bus06.webp)

### 03 · A Place to Call Home (An cư lạc nghiệp)

A rental listing on Maskbook brings you back to the market on Thursday. While you wait for the viewing, the caller says someone else wants the room. Do you send **2,000,000 VND** to reserve it sight unseen?

<details>
<summary>After the deposit decision (spoilers)</summary>

If you pay, you lose the deposit. If you hold off, you keep the money but spend the afternoon waiting. Back home, your conversation with Tuấn depends on that choice. He texts you about a room his friend has available. You reply and return to your draft, still due Friday at 17:00.

</details>

All payments use in-game money. Never enter real passwords, verification codes or financial details into Alex’s devices.

## Gallery

[Explore Sài Gòn](https://scammaze-fcaj-demo.vercel.app/saigon) outside the story in the FCAJ demo.

![An open laptop by the window and a glowing bedside lamp in Alex’s room](docs/assets/gameplay/fcaj-room-night.webp)

*City exploration · A quiet night at the boarding house.*

![A café sign and a streetlight seen through the open door of Alex’s room](docs/assets/gameplay/fcaj-street-night.webp)

*City exploration · Across the street from the boarding house.*

![Palm trees and lounge chairs beside the curved pool at Sông Xanh](docs/assets/gameplay/song-xanh-pool.webp)

*Sông Xanh · Poolside in daylight, from the project archive.*

![Illuminated tree sculptures cast pink and gold patterns across the courtyard at night](docs/assets/gameplay/song-xanh-light-garden.webp)

*Sông Xanh · The light garden after dark, from the project archive.*

## Controls

| Key | Action |
| --- | --- |
| `WASD` | Move. Use the mouse to look around. |
| `E` | Talk to someone or use an object |
| `P` | Toggle the phone. Use `Alt` + `P` while typing on the laptop. |
| `T` | Check tasks and deadlines |
| `M` | Open the city map outdoors and pick a destination |
| `R` | Choose a radio track when available |
| `1–3` | Pick a numbered reply when shown |
| `Esc` | Close a screen or pause |

## Cloud Save

Guest checkpoints stay in your browser. Choose **Continue** on the same site in the same browser profile. The Vercel demo and localhost keep separate saves.

**Switching devices?** On the FCAJ demo, choose **Sign in for cloud saves** and **Back up**. Sign in with the same account on the other device and choose **Cloud continue**. In **Settings → Cloud save**, you can enable autosave for the session. Backups can include thesis text, so keep it fictional.

Vercel hosts the game. The [optional Cloud Save backend](infrastructure/fcaj-cloud-save/README.md) uses Amazon Cognito for sign-in, API Gateway and Lambda for requests, and DynamoDB for one save slot per account.

## Getting started

Use **Node.js 22.12+** and **pnpm 10.26.0**. You can run the game locally without AWS credentials or API keys.

```bash
git clone https://github.com/teehihi/scam-maze-v2.git
cd scam-maze-v2
pnpm dev:game
```

`pnpm dev:game` installs dependencies from the lockfile and starts Vite. Open [localhost:5174](http://localhost:5174/) for the story. Use `/saigon` for standalone city exploration.

- [Game](apps/game/) · React 19, TypeScript, Vite 8 and Three.js via React Three Fiber. Explore the [active story](apps/game/src/game/narrative/activeScenario.ts) or the [save system](apps/game/src/game/saves/).
- [Shared types](packages/shared-types/) · TypeScript contracts used across the workspace.
- [Landing page](apps/landing/) · `pnpm dev:landing` runs the separate portal.

For a walkthrough of the AWS backend, see the [FCAJ Workshop](https://scammaze-fcaj-workshop.vercel.app/vi/).

## Credits and license

The [MIT license](LICENSE) covers the source code. Music, models, artwork and fonts retain their own terms.

- **World and art** · [Third-party notices](THIRD_PARTY_NOTICES.md) cover costoWRLD, Calipo, Poly Haven and other contributors. See also the [Phin Nhỏ cart and vendor credits](apps/game/public/assets/saigon/encounters/COFFEE_CART_CREDITS.md).
- **SCAMMAZE FM** · Men Le, Nart, Diizy, Lay, Kiper T and Low (Gecko Mob). The [soundtrack credits](docs/architecture/SOUNDTRACK.md) list tracks, composers and performers.
