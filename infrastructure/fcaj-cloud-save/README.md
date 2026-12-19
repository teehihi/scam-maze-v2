# SCAMMAZE FCAJ – Cloud Save

**Demo:** [SCAMMAZE FCAJ](https://scammaze-fcaj-demo.vercel.app/) runs on Vercel and connects to a dedicated AWS sandbox in Singapore. Cloud Save is optional; on the FCAJ demo, players can register and verify their own email. The original Kiroween repository is not used.

Baseline V2 `4851feb96c08281c0758c74fde1e896751e44c28`. One slot per Cognito account. Guests keep existing local checkpoint/Continue; cloud upload is opt-in and may include in-game thesis text after consent. Keep real information out of workshop saves. Loading the cloud slot hands the V3 envelope to existing Chapter 1 loading/replay; until a fresh local autosave, old local bytes are unchanged. No gameplay, permissions, network, or save migration changes in default no-config build. No telemetry or player data in logs.

## Try it in an isolated V2 checkout

On a clean checkout of **scam-maze-v2**, not the original Kiroween repository:
```sh
node --test infrastructure/fcaj-cloud-save/api.test.mjs
pnpm install --frozen-lockfile
pnpm --filter @scammaze/game typecheck
pnpm --filter @scammaze/game exec vitest run saveGame chapterProgress useCheckpointSaver continueAvailability
```

## Deploy a separate workshop sandbox

Prepare AWS CLI, SAM CLI, Node/pnpm and a least-privilege FCAJ sandbox session. Use a separate preview origin for two devices (HTTPS, no paths; default localhost fits two browser profiles on one machine only). No secrets in game/Vite. By default, a fresh lab is invite-only; create two dummy accounts in the console or pass `AllowPublicSignUp=true` to allow email-verified registration.
```sh
sh infrastructure/fcaj-cloud-save/build.sh
sam validate --lint --template-file infrastructure/fcaj-cloud-save/template.json --region ap-southeast-1
sam deploy --template-file infrastructure/fcaj-cloud-save/template.json --region ap-southeast-1 \
  --stack-name scammaze-fcaj-cloud-save --resolve-s3 --capabilities CAPABILITY_IAM \
  --parameter-overrides LoginPrefix=UNIQUE_SANDBOX_PREFIX GameOrigin=http://localhost:5174 \
    AdditionalGameOrigin=https://YOUR_GAME_PREVIEW
```

Use stack outputs CloudSaveApi, CognitoDomain, CognitoClientId for `VITE_CLOUD_SAVE_API`, `VITE_COGNITO_DOMAIN`, `VITE_COGNITO_CLIENT_ID`; rebuild the preview. Exact callback/logout are preview origin + `/`. For an already deployed localhost lab, use the optional SAM parameter `AdditionalGameOrigin=https://your-demo.vercel.app` so both explicitly listed origins remain available. Do not use wildcard CORS. API authorizer requires `scammaze-save/progress`. Test one safe synthetic Chapter 1 checkpoint from profile A: Back up → second profile/device A Cloud continue → compare objective/position; sign in as B, must show no A save. Delete only cloud copy (local stays); race-safe versions reject 409 without retry. Disable Vite settings/rebuild to roll back menu to guest behavior; no schema/legacy save changes. Delete sandbox stacks and assets only after confirming they are the intended pilot; DynamoDB table Retain prevents accidental stack deletion from destroying cloud saves. No PITR/telemetry deployed by this reference; CloudWatch Lambda logs configured for seven days without save contents.

## Save during play

Sign in, then select **Enable autosave** from the Cloud Save panel or pause menu. Consent applies to the current sign-in session. Existing local checkpoints remain the source; uploads are queued and coalesced. **Esc → Save now** also supports a one-time backup without enabling autosave. No save is sent until the player consents.

A stale revision never overwrites another device's cloud save. Local progress remains intact on conflicts or network errors. Browsers may show their own confirmation when closing a tab with a queued save; the game cannot customize that dialog or guarantee a transfer after the page closes.

## Apply the classic Cognito login theme

After the stack is ready, use its **CognitoPool** and **CognitoClientId** outputs. Select your AWS profile and region, then run from the repository root:

```sh
AWS_PROFILE=YOUR_PROFILE AWS_DEFAULT_REGION=ap-southeast-1 \
  sh infrastructure/fcaj-cloud-save/brand-login.sh USER_POOL_ID APP_CLIENT_ID
```

This adds the SCAMMAZE logo and menu colors to the selected app client only. It keeps the Lite plan and does not change sign-in, scopes, tokens, or saved progress. Reapply after creating a new client. Open the demo, click **Sign in for cloud saves** in the bottom-right corner, then sign in with a workshop test account or select **Sign up** when self-registration is enabled. Access to the game without an account is unchanged.

## Checks and limits

Mock API suite proves unauthorized rejection, cross-account isolation, shape/UTF‑8 size guards, one stale-write conflict, save/read and delete/recreate in an in-memory store. It cannot prove AWS's authorizer/RBAC, browser OAuth, actual replay of a full checkpoint, or non-production account compatibility. Shared V2 parser/reducer do actual server validation. The test deliberately uses a simplified validation stub. Record live screenshots, real request statuses and DynamoDB isolation only after the team's own sandbox exercise.
