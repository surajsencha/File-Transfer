const signalingUrl =
  import.meta.env.VITE_SIGNALING_SERVER_URL?.trim() || "ws://localhost:3000";

export const ws = new WebSocket(signalingUrl);
