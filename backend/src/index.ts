import express from "express";
import { WebSocketServer, WebSocket } from "ws";

const app = express();
const server = app.listen(3000, () => {
  console.log("Server running on port 3000");
});

const wss = new WebSocketServer({ server });
const clients: WebSocket[] = [];

const sendToPeer = (sender: WebSocket, message: object) => {
  clients.forEach((client) => {
    if (client !== sender && client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(message));
    }
  });
};

wss.on("connection", (socket) => {
  if (clients.length >= 2) {
    socket.send(JSON.stringify({ type: "SERVER_FULL" }));
    socket.close(1008, "Only two peers are supported");
    return;
  }

  clients.push(socket);
  socket.send(JSON.stringify({ type: "CONNECTED", peerCount: clients.length }));

  if (clients.length === 2) {
    clients[0]?.send(JSON.stringify({ type: "PEER_CONNECTED" }));
  }

  socket.on("message", (message) => {
    let request: { type?: string; [key: string]: unknown };

    try {
      request = JSON.parse(message.toString());
    } catch {
      socket.send(JSON.stringify({ type: "INVALID_MESSAGE" }));
      return;
    }

    if (
      request.type === "OFFER" ||
      request.type === "ANSWER" ||
      request.type === "ICE_CANDIDATE"
    ) {
      sendToPeer(socket, {
        type:
          request.type === "OFFER"
            ? "GOT_OFFER"
            : request.type === "ANSWER"
              ? "GOT_ANSWER"
              : "ICE_CANDIDATE_RECEIVED",
        offer: request.offer,
        answer: request.answer,
        iceCandidate: request.iceCandidate,
      });
    }
  });

  socket.on("close", () => {
    const index = clients.indexOf(socket);
    if (index !== -1) clients.splice(index, 1);
    sendToPeer(socket, { type: "PEER_DISCONNECTED" });
    console.log("Client Disconnected");
  });

  console.log("Client Connected");
});
