# Cloudflare Signaling Worker

This folder contains the Cloudflare replacement for the Express + `ws` signaling server.

## Behavior

- Supports one pair of connected browsers at a time, matching the original backend.
- Does not create rooms, room codes, or room IDs.
- Relays only WebRTC `OFFER`, `ANSWER`, and `ICE_CANDIDATE` signaling messages.
- File contents are not sent through this Worker; file bytes travel directly over the WebRTC DataChannel.
- Uses a SQLite-backed Durable Object with the WebSocket Hibernation API.

## Local development

From this folder:

```bash
npm install
npx wrangler dev
```

The local Worker URL is printed by Wrangler. Point the frontend's `VITE_SIGNALING_SERVER_URL` variable to its WebSocket URL (usually `ws://localhost:8787`).

## Deploy

Connect this folder to the existing Cloudflare Worker named `file-transfer-signaling` using Workers Builds:

- Git repository: `surajsencha/File-Transfer`
- Branch: `main`
- Root directory: `cloudflare-worker`
- Deploy command: `npx wrangler deploy`

The Worker name in the Cloudflare dashboard must match `name` in `wrangler.jsonc`.

After deployment, set this Vercel project environment variable:

```text
VITE_SIGNALING_SERVER_URL=wss://file-transfer-signaling.<your-workers-subdomain>.workers.dev
```

Redeploy the Vercel frontend after setting the variable.

## Important limitation

This preserves the current project's one-pair-at-a-time behavior across the entire deployment. It is not a multi-room service. The existing Express backend remains available for local development.
