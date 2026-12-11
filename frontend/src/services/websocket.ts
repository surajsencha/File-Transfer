const signalingUrl =
  import.meta.env.VITE_SIGNALING_SERVER_URL?.trim() ||
  (import.meta.env.DEV
    ? "ws://localhost:3000"
    : "wss://file-transfer.senchasuraj96.workers.dev");

export const ws = new WebSocket(signalingUrl);
