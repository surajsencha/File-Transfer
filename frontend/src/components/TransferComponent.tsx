type Props = {
  file: File | null;
  onFileChange: (file: File | null) => void;
  onSend: () => void;
  uploadProgress: number;
  downloadProgress: number;
  incomingFile: { name: string; size: number } | null;
  canSend: boolean;
};

const formatSize = (size: number) => `${(size / 1024 / 1024).toFixed(2)} MB`;

export const TransferComponent = ({ file, onFileChange, onSend, uploadProgress, downloadProgress, incomingFile, canSend }: Props) => (
  <section className="card transfer-card">
    <div className="card-heading"></div>
    <label className="file-picker">
      <input type="file" onChange={(event) => onFileChange(event.target.files?.[0] ?? null)} />
      <span className="upload-icon">↑</span>
      <strong>{file ? "Choose another file" : "Choose a file"}</strong>
      <small>Any file type, any size</small>
    </label>
    {file && <div className="file-row"><span>{file.name}</span><small>{formatSize(file.size)}</small></div>}
    <button className="button button-dark send-button" onClick={onSend} disabled={!file || !canSend}>
      {canSend ? "Send file" : "Waiting for peer"}
    </button>
    {file && <Progress label="Upload" value={uploadProgress} />}
    {incomingFile && <div className="incoming"><span>Incoming: {incomingFile.name}</span><small>{formatSize(incomingFile.size)}</small></div>}
    {incomingFile && <Progress label="Download" value={downloadProgress} />}
  </section>
);

const Progress = ({ label, value }: { label: string; value: number }) => (
  <div className="progress-row"><div><span>{label}</span><span>{value}%</span></div><div className="progress-track"><i style={{ width: `${value}%` }} /></div></div>
);
