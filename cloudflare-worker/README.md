# Cloudflare Signaling Worker

This folder contains the Cloudflare replacement for the Express + `ws` signaling server.

## Behavior

- Supports one pair of connected browsers at a time, matching the existing backend.
- Uses one global signaling coordinator. There are no room codes, room creation, or multiple sessions.
- Relays only WebRTC `OFFER`, `ANSWER`, and `ICE_CANDIDATE` signaling messages.
- File contents are not sent through this Worker; file bytes travel directly over the WebRTC DataChannel.
- Uses a SQLite-backed Durable Object with the WebSocket Hibernation API.

## Local development

From this folder:

```bash
npm install
npm run dev
```

Wrangler prints the local Worker URL (usually `http://localhost:8787`). For local frontend development, set `VITE_SIGNALING_SERVER_URL=ws://localhost:8787` in `frontend/.env.local`.

## Deploy from GitHub

In Cloudflare:

1. Open **Workers & Pages** and choose **Create application**.
2. Choose the GitHub repository deployment option and authorize GitHub if prompted.
3. Select repository `surajsencha/File-Transfer` and branch `main`.
4. Set the Worker name to `file-transfer-signaling`.
5. Set **Root directory** to `cloudflare-worker`.
6. Leave **Build command** empty and set **Deploy command** to `npx wrangler deploy`.
7. Save and deploy.

The Worker name must match the `name` in `wrangler.jsonc`. That file binds the `SignalingCoordinator` Durable Object class and declares its SQLite storage.

After deployment, copy the Worker URL. It will look like:

```text
https://file-transfer-signaling.<your-workers-subdomain>.workers.dev
```

In Vercel, open the frontend project's **Settings → Environment Variables** and add:

```text
VITE_SIGNALING_SERVER_URL=wss://file-transfer-signaling.<your-workers-subdomain>.workers.dev
```

Replace the placeholder with your actual Cloudflare Workers subdomain. Apply it to Production (and Preview too, if needed), save, then redeploy the Vercel frontend.

## Important

The existing Express backend remains in `backend/` and can still be used locally. The Cloudflare Worker is a separate deployment target and intentionally keeps the original one-pair-at-a-time behavior. This Worker only relays signaling; WebRTC connectivity across some networks may also require STUN/TURN servers.

## Automatic deployments

Workers Builds is connected to the `main` branch with `/cloudflare-worker` as its root directory. Each new commit pushed to `main` triggers a production build and deployment.
