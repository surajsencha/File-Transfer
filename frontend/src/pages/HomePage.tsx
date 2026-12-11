import { useEffect, useRef, useState } from "react";
import { TransferComponent } from "../components/TransferComponent";
import { ws } from "../services/websocket";

type RoomMessage = {
  type: string;
  peerCount?: number;
  offer?: RTCSessionDescriptionInit;
  answer?: RTCSessionDescriptionInit;
  iceCandidate?: RTCIceCandidateInit;
};

export function HomePage() {
  const channelRef = useRef<RTCDataChannel | null>(null);
  const [connectionStatus, setConnectionStatus] = useState("Connecting...");
  const [file, setFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [incomingFile, setIncomingFile] = useState<{ name: string; size: number } | null>(null);
  const incoming = useRef({
    name: "",
    size: 0,
    mimeType: "application/octet-stream",
    chunks: [] as ArrayBuffer[],
    bytes: 0,
  });

  useEffect(() => {
    const peerConnection = new RTCPeerConnection();
    const handleChannelMessage = (event: MessageEvent) => {
      if (typeof event.data === "string") {
        const data = JSON.parse(event.data);
        if (data.type === "FILE_INFO") {
          incoming.current = { name: data.name, size: data.size, mimeType: data.mimeType, chunks: [], bytes: 0 };
          setIncomingFile({ name: data.name, size: data.size });
          setDownloadProgress(0);
        }
        return;
      }

      const transfer = incoming.current;
      transfer.chunks.push(event.data);
      transfer.bytes += event.data.byteLength;
      const progress = Math.min(100, Math.floor((transfer.bytes / transfer.size) * 100));
      setDownloadProgress(progress);

      if (transfer.bytes >= transfer.size) {
        const url = URL.createObjectURL(new Blob(transfer.chunks, { type: transfer.mimeType }));
        const link = document.createElement("a");
        link.href = url;
        link.download = transfer.name;
        link.click();
        URL.revokeObjectURL(url);
      }
    };

    const configureChannel = (channel: RTCDataChannel) => {
      channelRef.current = channel;
      channel.binaryType = "arraybuffer";
      channel.onmessage = handleChannelMessage;
      channel.onopen = () => setConnectionStatus("Ready to transfer");
      channel.onclose = () => setConnectionStatus("Peer disconnected");
    };

    peerConnection.ondatachannel = (event) => configureChannel(event.channel);
    peerConnection.onicecandidate = (event) => {
      if (event.candidate && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "ICE_CANDIDATE", iceCandidate: event.candidate }));
      }
    };

    ws.onopen = () => setConnectionStatus("Connected");
    ws.onclose = () => setConnectionStatus("Server disconnected");
    ws.onerror = () => setConnectionStatus("Connection error");
    ws.onmessage = async (event) => {
      const message: RoomMessage = JSON.parse(event.data);

      if (message.type === "CONNECTED") {
        setConnectionStatus(message.peerCount === 2 ? "Connected" : "Waiting for peer");
      } else if (message.type === "PEER_CONNECTED") {
        configureChannel(peerConnection.createDataChannel("file-transfer"));
        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);
        ws.send(JSON.stringify({ type: "OFFER", offer }));
        setConnectionStatus("Connecting to peer...");
      } else if (message.type === "GOT_OFFER") {
        if (!message.offer) return;
        await peerConnection.setRemoteDescription(message.offer);
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);
        ws.send(JSON.stringify({ type: "ANSWER", answer }));
      } else if (message.type === "GOT_ANSWER") {
        if (!message.answer) return;
        await peerConnection.setRemoteDescription(message.answer);
      } else if (message.type === "ICE_CANDIDATE_RECEIVED") {
        await peerConnection.addIceCandidate(message.iceCandidate);
      } else if (message.type === "PEER_DISCONNECTED") {
        setConnectionStatus("Peer disconnected");
        channelRef.current = null;
      } else if (message.type === "SERVER_FULL") {
        setConnectionStatus("Server is full");
      }
    };

    return () => {
      ws.onmessage = null;
      peerConnection.close();
    };
  }, []);

  const sendFile = async () => {
    const channel = channelRef.current;
    if (!file || !channel || channel.readyState !== "open") return;

    setUploadProgress(0);
    channel.send(JSON.stringify({ type: "FILE_INFO", name: file.name, size: file.size, mimeType: file.type }));
    const chunkSize = 64 * 1024;
    for (let offset = 0; offset < file.size; offset += chunkSize) {
      while (channel.bufferedAmount > 1024 * 1024) {
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      const buffer = await file.slice(offset, offset + chunkSize).arrayBuffer();
      channel.send(buffer);
      setUploadProgress(Math.floor(((offset + buffer.byteLength) / file.size) * 100));
    }
  };

  return (
    <main className="app-shell">
      <header className="site-header">
        <div>
          <p className="eyebrow">PRIVATE FILE TRANSFER</p>
          <h1>Send files, simply.</h1>
        </div>
        <span className="status"><i />{connectionStatus}</span>
      </header>
      <section className="workspace">
        <TransferComponent
          file={file}
          onFileChange={setFile}
          onSend={sendFile}
          uploadProgress={uploadProgress}
          downloadProgress={downloadProgress}
          incomingFile={incomingFile}
          canSend={connectionStatus === "Ready to transfer"}
        />
      </section>
     
    </main>
  );
}
