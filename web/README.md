# GRAM Miner · Mini App (web)

React 19 + Vite 8 + TypeScript Telegram Mini App for the «Копальня» (Kopalnya) idle game. The backend lives in a separate repository, `gram-miner-backend` (Fastify API, grammY bot, BullMQ worker).

The UI is a port of the original static Mini App (`../static`). It keeps the same design tokens, the turbine and its physics, the Phosphor duotone icons, cards, tab bar and toasts.

## Structure

```
index.html                Mini App entry point
src/
  main.tsx                Mini App entry
  app/                    shell: App, Providers, Header, TabBar, navigation (+ Telegram BackButton), BootScreen
  features/
    home/                 turbine, live GRAM counter, storage bar, collect, jackpot, box pill, cold start
    servers/              tier shop (Stars / TON / GRAM), slots, owned servers, TON payment sheet, invoice polling
    friends/              invite link, rank progress, combo / pity, reward boxes, live feed
    box/                  box opening sheet, reel (honest: fillers drawn from the published odds), odds table
    wallet/               GRAM balance, TON Connect + ton_proof verification
    more/                 rules, odds disclosure, sound, language
  components/             Icon sprite, Turbine (+ engine), Button, Sheet, Note, ProgressBar, Countdown, AnimatedOre, Toast
  lib/                    api client, endpoints, telegram wrapper, money (BigInt), mining projection, time, sound, random
  state/                  tiny useSyncExternalStore stores: game state, prefs, toast
  i18n/                   typed dictionaries (en is the key source, uk must match it)
  shared/contracts.ts     generated copy of the backend contract — do not edit
  styles/                 tokens → base → components → feature styles
```

## Money

Every amount comes from the API as a decimal integer string: GRAM in **nano-GRAM** (1 GRAM = 10⁹ nGRAM), TON in **nanoton**. The app converts them with `BigInt` only and never uses floating point for money. The live counter on the home screen is a display projection of the server state (`pending + rate × elapsed`, capped at storage). The server stays the source of truth, and `/collect` returns the authoritative amount.

## Local development

```bash
corepack pnpm install
cp .env.example .env.local      # point VITE_API_URL at the API
corepack pnpm dev               # http://localhost:5173
```

Outside Telegram, set `VITE_DEV_USER` to a numeric Telegram id. The app then sends `X-Dev-User` instead of `initData`, and the API accepts it only when it runs with `DEV_MODE=true`. To simulate opening the app from an invite link, also set `VITE_DEV_START_PARAM=r_<code>`.

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | API origin, e.g. `https://api.gram-miner.example.com` |
| `VITE_DEV_USER` | dev only: Telegram id to impersonate (requires API `DEV_MODE=true`) |
| `VITE_DEV_START_PARAM` | dev only: simulated `start_param` (`r_<code>`) |
| `VITE_TONCONNECT_MANIFEST_URL` | absolute URL of `tonconnect-manifest.json` (defaults to `<origin>/tonconnect-manifest.json`) |
| `VITE_TWA_RETURN_URL` | where wallets return after signing, e.g. `https://t.me/<bot>/<app>` |

Edit `public/tonconnect-manifest.json` with the real public URL, name and a 180×180 icon before going live. Wallets fetch it from the internet.

## Contract with the backend

`src/shared/contracts.ts` is a verbatim copy of `gram-miner-backend/packages/core/src/contracts.ts`, a set of zod schemas. Every API response is parsed with the matching schema. After the backend contract changes:

```bash
corepack pnpm sync:contracts                     # expects ../../gram-miner-backend
BACKEND_DIR=/path/to/backend corepack pnpm sync:contracts
```

Then run `corepack pnpm typecheck`. Contract drift shows up as type errors.

## Rate limits

The API allows 30 requests per minute per user, so the app polls modestly:
- state every 15 s and referrals every 30 s, skipped while the app is hidden;
- invoices every 4 s for the first minute, then every 10 s, only while a payment is in flight, paused while the app is hidden.

## Build & deploy

```bash
corepack pnpm typecheck
corepack pnpm build             # → dist/ (index.html, assets/)
```

`dist/` is static: serve it from any static host or CDN over HTTPS. Then:
1. set the Mini App URL in @BotFather to the hosted `index.html`;
2. in the backend `.env`: add the hosted origin to `API_CORS_ORIGINS`, set `WEB_APP_URL` (the bot's launch button) and add the Mini App host to `TON_PROOF_DOMAINS`;

Vendor code is split into stable chunks (`react`, `tonconnect`, `vendor`) for long-term caching.

The free deploy publishes `web/` as the Render static site `gram-miner-web` (https://gram-miner-web.onrender.com), defined in `render.free.yaml` in the backend repo. Render rebuilds it on every push to `main` that touches `web/`. `public/tonconnect-manifest.json` points at that URL. The backend runs on Render's free plan, which sleeps after 15 minutes without requests, so `.github/workflows/keep-alive.yml` pings `$API_URL/health` every 5 minutes (repository variable `API_URL`).

## Product notes

- GRAM in the app is a closed in-game currency (stored as nano-GRAM, 1 GRAM = 10⁹), shown with the app's own coin mark — it is not the GRAM coin (formerly Toncoin). It buys servers and cannot be sold, withdrawn or exchanged for TON; there is deliberately no withdrawal UI and no price shown to players.
- Amount formatting (6 / 4 / 2 / 0 decimals by size, speed in GRAM/s with 6 decimals) lives in `src/shared/units.ts`, vendored from the backend together with the contract; `GramAmount` / `AnimatedGram` render number + coin.
- The reward-box reel stops on the result the server already decided. Every other cell, including the ones next to the stop cell, is drawn at random from the published odds (`odds` in `/referrals`), and near-misses are never staged. The odds are shown in the box sheet and on the More screen.
