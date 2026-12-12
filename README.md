# mini bots

A Devin-style hosted Discord bot platform built on `mini-interactions` and the `neo-ui` component language. Non-developers sign in with Discord, connect Vercel, paste a bot token, and edit slash commands through forms. The bot runtime runs in the user's own Vercel project; the platform is only the control plane.

## Repository layout

- `apps/platform` — Next.js App Router control plane and dashboard.
- `templates/bot-runtime` — generic Vercel serverless Discord runtime deployed into each user's project.
- `packages/command-schema` — shared TypeScript types, zod validator, and Discord command payload mapper.

## Architecture

```text
Discord OAuth ─┐
               ├─ apps/platform (control plane, own MongoDB)
Vercel OAuth ──┘        │
                        │ Vercel REST API: project, env, deployment
                        ▼
              user's Vercel project
                        │
                        ├─ templates/bot-runtime /api/interactions
                        ├─ /api/admin/commands ( Bearer RUNTIME_ADMIN_SECRET )
                        └─ user's MongoDB Atlas (commands + user/guild data)
```

The platform database stores users, Vercel installation ids, bot metadata, encrypted runtime admin secrets, and provisioning state. It does **not** store Discord bot tokens or user `MONGODB_URI` values.

## Vercel integration investigation (current docs)

1. **OAuth/token model.** Connected-account integrations are installed from their Marketplace/integration URL. Vercel calls the configured redirect URL with `code`, `configurationId`, optional `teamId`, and `next`. The code is exchanged once at `POST https://api.vercel.com/v2/oauth/access_token` within 30 minutes. Long-lived installation tokens are deprecated; new integrations should save the installation/configuration id (`icfg_...`) and request one-hour tokens as needed with `grant_type=client_credentials`, HTTP Basic integration credentials, and `installation_id`. Following Vercel’s current warning, this implementation saves only the installation id and does not store or reuse the access token returned by the code exchange; ongoing API calls use freshly minted installation tokens.
2. **Required integration scopes.** The integration needs read/write `project`, read/write `deployment`, read/write `global-project-env-vars`, and read `integration-configuration`. `project-env-vars` alone is insufficient because it only covers integration-owned variables; the platform must read Marketplace-created `MONGODB_URI` and manage user-owned `USER_*` variables. Team/user scopes are optional conveniences, not required for the create-bot flow. Vercel's scope documentation still illustrates some project routes as `/v9`, while the current API reference uses `POST /v11/projects`; this implementation uses the current endpoint reference (`/v11/projects`, `/v10/projects/{id}/env`, `/v13/deployments`).
3. **MongoDB Atlas Marketplace.** A native Marketplace resource cannot be provisioned directly by our integration on the customer's behalf. The Marketplace Partner API `POST /v1/installations/{installationId}/resources` is an endpoint implemented by the partner (MongoDB) and called by Vercel, not an API third-party integrations can call to create Atlas resources. The implemented fallback is therefore correct: deep-link to MongoDB Atlas in the Marketplace, ask the user to connect it to the project, poll project env vars for `MONGODB_URI`, and show a visible **Waiting for database** state.
4. **Deploying the runtime.** Git is not required. `POST /v13/deployments` supports non-git deployments with inline small files; larger files can first be uploaded with `POST /v2/files` and referenced by SHA. This implementation inline-deploys the small TypeScript serverless template directly, so users do not need a GitHub repository.
5. **State validation.** Discord OAuth uses a normal dynamic `state`. The Vercel integration callback implementation requires a round-tripped `state` and a same-user cookie before accepting `code`/`configurationId`. When registering the integration, the installation link must preserve that query parameter; if a Vercel integration type cannot round-trip it, the connection flow should not be deployed until Vercel confirms the supported CSRF mechanism.

## Platform environment variables

Create `apps/platform/.env.local`:

```bash
PLATFORM_ENCRYPTION_KEY=openssl-rand-base64-32
MONGODB_URI=mongodb+srv://...
PLATFORM_DATABASE=mini_bot_platform
DISCORD_CLIENT_ID=...
DISCORD_CLIENT_SECRET=...
VERCEL_INTEGRATION_CLIENT_ID=...
VERCEL_INTEGRATION_CLIENT_SECRET=...
VERCEL_INTEGRATION_SLUG=your-integration-slug
# or VERCEL_INTEGRATION_INSTALL_URL=https://vercel.com/integrations/your-integration/new
SESSION_SECRET=openssl-rand-base64-32
APP_URL=http://localhost:3000
```

Optional:

```bash
VERCEL_MONGODB_MARKETPLACE_URL=https://vercel.com/marketplace/mongodbatlas/atlas
```

## Registering the Vercel integration

1. Create a connectable account integration in the Vercel Integration Console.
2. Enable short-lived access tokens (new integrations do this by default).
3. Set the redirect URL to `https://<platform-domain>/api/auth/vercel/callback` (or `http://localhost:3000/api/auth/vercel/callback` for development).
4. Request read/write access for projects, deployments, and all project environment variables, plus read access for integration configuration.
5. Set `VERCEL_INTEGRATION_CLIENT_ID`, `VERCEL_INTEGRATION_CLIENT_SECRET`, and either `VERCEL_INTEGRATION_SLUG` or `VERCEL_INTEGRATION_INSTALL_URL`.

## Discord application setup

The platform needs one Discord application only for user sign-in. Set its OAuth redirect to:

```text
http://localhost:3000/api/auth/discord/callback
```

End users paste tokens for their own bot applications. The create-bot flow validates each token with `GET /applications/@me`, then uses `PATCH /applications/@me` to set `interactions_endpoint_url` after deployment.

## Vercel project settings for this repository

The dashboard lives in a monorepo subdirectory. When connecting this repository to Vercel, set the project root directory to `apps/platform`, framework to Next.js, install command to `cd ../.. && npm install`, and build command to `cd ../.. && npm run build`. Building from the workspace root is required because the platform embeds the generated runtime template and command schema workspace.

## Local development

```bash
npm install
npm run dev -w mini-bot-platform
```

The platform runs on <http://localhost:3000>.

To test a runtime locally, copy env vars into `templates/bot-runtime/.env` and run it through Vercel's local development server:

```bash
cd templates/bot-runtime
vercel dev
```

Discord requires HTTPS for interactions. Tunnel the local runtime and temporarily configure the bot application's interactions endpoint:

```bash
cloudflared tunnel --url http://localhost:3000
# or ngrok http 3000
```

Use the tunnel URL as `https://<tunnel>/api/interactions`. Unit tests cover the signed interaction path without a live Discord application.

## Runtime API

`POST /api/interactions` verifies Discord Ed25519 signatures with `DISCORD_PUBLIC_KEY`, loads command definitions from MongoDB, interprets them, and answers Discord.

Admin routes require `Authorization: Bearer <RUNTIME_ADMIN_SECRET>` with constant-time comparison:

- `GET/POST /api/admin/commands`
- `GET/PUT/DELETE /api/admin/commands/:id`
- `POST /api/admin/cache/invalidate`
- `GET /api/admin/health`

Runtime environment variables:

- `DISCORD_BOT_TOKEN` — sensitive
- `DISCORD_PUBLIC_KEY`
- `DISCORD_APPLICATION_ID`
- `MONGODB_URI` — from MongoDB Atlas Marketplace
- `RUNTIME_ADMIN_SECRET` — sensitive, generated by the platform
- `USER_*` — user-defined variables exposed as `{env.USER_*}`

## Command runtime behavior

- Linear steps, maximum 25 executed steps.
- Maximum 5 Discord REST calls per interaction.
- Slow commands defer before Discord's initial-response deadline and edit the original response when complete.
- Errors produce a friendly ephemeral response and structured logs containing `commandId`, `stepIndex`, and a redacted error message.
- Commands are cached for about 30 seconds, but a MongoDB-backed version counter invalidates warm caches across serverless instances when admin CRUD changes them.
- `syncCommands()` runs after command mutations globally and for the bot's first 200 current guilds; guild copies propagate quickly, while the global copy covers future guilds. No runtime redeploy is needed.

## Tests

```bash
npm test
```

Coverage includes:

- command schema validation and Discord payload mapping
- reply, `if`, `setData`, role side effects, template variables, and guardrail limits
- signed Discord PING, signed slash-command execution, and invalid signatures
- AES-256-GCM encryption round-trip, tamper failure, comparison, and redaction

## Out of scope / follow-ups

Visual canvas, custom user code, HTTP-request or AI steps, analytics charts, log streaming, billing, team collaboration, and a templates marketplace.
