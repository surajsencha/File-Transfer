# File Transfer

A simple browser-based file transfer app that connects two peers directly. Files travel over a WebRTC data channel; a small WebSocket server coordinates the peer connection.

**Live demo:** [file-transfer-mocha.vercel.app](https://file-transfer-mocha.vercel.app/)

## What It Does

Choose a file in the browser and send it to the other connected peer. The app displays connection status and upload/download progress.

## Key Features

- **Peer-to-peer transfer** - File data is sent directly between browsers using WebRTC.
- **WebSocket signaling** - A lightweight backend exchanges WebRTC connection messages.
- **Transfer progress** - See upload and download progress in the interface.
- **Simple setup** - Run the frontend and signaling server locally with Node.js.
- **Two-peer room** - The signaling server accepts up to two simultaneous connections.

## How It Works

```text
Browser A ── signaling messages ── WebSocket server ── signaling messages ── Browser B
Browser A ═════════════ WebRTC data channel (file bytes) ═════════════ Browser B
```

1. Both browsers connect to the WebSocket signaling server.
2. The server forwards WebRTC offers, answers, and ICE candidates between them.
3. The browsers establish a WebRTC data channel and transfer the file directly.

The backend handles connection signaling; the file contents are sent through the peer-to-peer data channel.

## Tech Stack

| Area | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Signaling server | Node.js, Express, WebSocket (`ws`) |
| File transfer | WebRTC data channels |

## Project Layout

```text
frontend/    # React application and file-transfer interface
backend/     # WebSocket signaling server
```

## Quick Start

### Requirements

- Node.js and npm
- A modern browser with WebRTC support

### Run the signaling server

```bash
cd backend
npm install
npm run dev
```

The server listens on port `3000`.

### Run the frontend

In another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite. Connect a second browser window or device to the same frontend to pair with the first peer. The current frontend signaling URL is `ws://localhost:3000`, so the backend must be reachable at that address from the browser.

### Build and lint the frontend

```bash
cd frontend
npm run build
npm run lint
```

## Notes

- The signaling server supports one pair at a time; additional connections are rejected while both peer slots are occupied.
- The frontend currently uses a fixed local WebSocket URL. For use across devices or in production, update it to the reachable signaling-server URL and serve the frontend and signaling endpoint appropriately.
- WebRTC connectivity across different networks may require STUN/TURN configuration; this project currently creates its peer connection without specifying ICE servers.

## Current Limitations

- No room codes or multiple independent transfer sessions.
- No configurable signaling-server URL.
- No explicit file-size limit or transfer cancellation control.
- No STUN/TURN server configuration for challenging network environments.
