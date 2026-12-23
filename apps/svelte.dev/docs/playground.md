# Playground: saving apps

Logged-in users can save, fork and list apps (`/apps`), with a GitHub account, an atproto account, or both. New apps and forks go to the default destination: the tab marked "default" on `/apps` (`save_to` cookie), else the first available below. Saving your own app updates it where it lives; saving someone else's copies it to the default.

| Destination        | Storage                                                                |
| ------------------ | ---------------------------------------------------------------------- |
| Atmosphere public  | `dev.svelte.playground` record on the user's PDS                       |
| Atmosphere private | same record, inside the personal space `dev.svelte.playground.private` |
| GitHub             | Supabase (`gist` table + `login`/`get_user`/`logout`/`gist_*` rpcs)    |

Public atproto apps are readable by anyone at `/playground/<handle>/<rkey>` and listed at `/apps/<handle>`.

## atproto

Built on [airspace](https://getair.space), in `src/lib/atproto/`. The server stores nothing.

- Login, writes and private apps go straight from the browser to the PDS (`browser.ts`). Tokens stay in the browser (IndexedDB, DPoP-bound).
- The server only reads public apps (`apps.ts`) and serves the OAuth client metadata.
- The `at_account` cookie (`account.ts`) tells the server who is logged in, so a reload renders right the first time. Display only, it grants nothing.
- A login lasts 2 weeks at most, the atproto limit for browser clients. A dead session opens the login popup, then the action is retried once.
- A PDS can't search or offset, so a listing walks at most 500 records (`MAX_RECORDS`, the count then reads `500+`).
- Scripts on our origin could use the login, so playground previews lose `allow-same-origin` once an Atmosphere account is linked. Markdown previews never have it.
- Handle suggestions (`HandleInput.svelte`) come from Bluesky's public API, so what is typed there is sent to it. Without it, the field is a plain input.

## Dev

Open `http://127.0.0.1:5173`: atproto OAuth forbids `localhost`, so dev redirects it.

Click "log in" in the playground: without GitHub credentials the popup explains how to register an OAuth app (callback `http://127.0.0.1:5173/auth/callback`) and what to put in `.env.local`. atproto needs no setup.

Without `SUPABASE_URL`/`SUPABASE_KEY`, sessions and apps are stored in `tmp/playground.json` (`src/lib/db/dev.js`) so save/fork/list work locally. Loading an id that isn't there proxies to svelte.dev, so existing playground links still open.

## Prod

```
GITHUB_CLIENT_ID=...
GITHUB_CLIENT_SECRET=...
SUPABASE_URL=...
SUPABASE_KEY=...
```

atproto needs no env var and no table.

## Lexicons

`dev.svelte.playground` (the app record) and `dev.svelte.playground.private` (the space holding private apps) are published on @svelte.dev (`did:plc:b6gbde64ngpelprsvnphc2l2`) and resolve through the `_lexicon.svelte.dev` and `_lexicon.playground.svelte.dev` TXT records. The `space:` scope is only granted once the space is published. To publish from the TypeScript model, with an app password of @svelte.dev:

```
AIRSPACE_APP_PASSWORD=... npx airspace lexicons publish --identity svelte.dev --lexicons src/lib/atproto/lexicons.ts
```

Private apps need a PDS with spaces (the reference PDS has them since December 2026). The login form offers them, checked by default, and only asks for them when the PDS has spaces. `/accounts` shows whether it does, and can enable them later.
