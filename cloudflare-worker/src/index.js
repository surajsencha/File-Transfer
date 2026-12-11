import { DurableObject } from "cloudflare:workers";

/**
 * This Worker exposes one shared signaling endpoint.
 * The Durable Object intentionally supports one pair of peers globally,
 * matching the existing Express backend. No room IDs or room creation are used.
 */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const isWebSocket =
      request.method === "GET" &&
      request.headers.get("Upgrade")?.toLowerCase() === "websocket";

    if (isWebSocket) {
      const id = env.SIGNALING_ROOM.idFromName("single-global-pair");
      const room = env.SIGNALING_ROOM.get(id);
      return room.fetch(request);
    }

    if (request.method === "GET" && url.pathname === "/") {
      return Response.json({
        service: "file-transfer-signaling",
        status: "ok",
        websocket: "Connect using a WebSocket upgrade request.",
      });
    }

    return new Response("Not Found", { status: 404 });
  },
};

/**
 * Coordinates WebRTC signaling for at most two connected browsers.
 * File bytes never pass through this class; they travel over WebRTC DataChannel.
 */
export class SignalingRoom extends DurableObject {
  async fetch(request) {
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response("Expected a WebSocket upgrade request.", {
        status: 426,
      });
    }

    const activeSockets = this.ctx
      .getWebSockets()
      .filter((socket) => socket.readyState === WebSocket.OPEN);

    const [client, server] = Object.values(new WebSocketPair());

    // Preserve the existing backend's SERVER_FULL message for a third peer.
    if (activeSockets.length >= 2) {
      server.accept();
      server.send(JSON.stringify({ type: "SERVER_FULL" }));
      server.close(1008, "Only two peers are supported");
      return new Response(null, { status: 101, webSocket: client });
    }

    // Hibernation-compatible acceptance keeps valid peer sockets alive while idle.
    this.ctx.acceptWebSocket(server);

    server.send(
      JSON.stringify({
        type: "CONNECTED",
        peerCount: activeSockets.length + 1,
      }),
    );

    if (activeSockets.length === 1) {
      activeSockets[0].send(JSON.stringify({ type: "PEER_CONNECTED" }));
    }

    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(socket, rawMessage) {
    if (typeof rawMessage !== "string") {
      socket.send(JSON.stringify({ type: "INVALID_MESSAGE" }));
      return;
    }

    let request;
    try {
      request = JSON.parse(rawMessage);
    } catch {
      socket.send(JSON.stringify({ type: "INVALID_MESSAGE" }));
      return;
    }

    const outgoingTypes = {
      OFFER: "GOT_OFFER",
      ANSWER: "GOT_ANSWER",
      ICE_CANDIDATE: "ICE_CANDIDATE_RECEIVED",
    };

    const outgoingType = outgoingTypes[request?.type];
    if (!outgoingType) return;

    const message = {
      type: outgoingType,
      offer: request.offer,
      answer: request.answer,
      iceCandidate: request.iceCandidate,
    };

    for (const peer of this.ctx.getWebSockets()) {
      if (peer !== socket && peer.readyState === WebSocket.OPEN) {
        peer.send(JSON.stringify(message));
      }
    }
  }

  webSocketClose(socket, code) {
    // 1006 is an abnormal disconnect: no Close frame was received to acknowledge.
    if (code !== 1006 && socket.readyState !== WebSocket.CLOSED) {
      try {
        // The runtime auto-replies to valid Close frames on this compatibility date.
        // Calling close() is safe and also supports older runtime behavior.
        socket.close();
      } catch {
        // The runtime may already have completed the close handshake.
      }
    }

    this.notifyPeerDisconnected(socket);
  }

  webSocketError(socket) {
    this.notifyPeerDisconnected(socket);
  }

  notifyPeerDisconnected(disconnectedSocket) {
    for (const peer of this.ctx.getWebSockets()) {
      if (peer !== disconnectedSocket && peer.readyState === WebSocket.OPEN) {
        peer.send(JSON.stringify({ type: "PEER_DISCONNECTED" }));
      }
    }
  }
}
