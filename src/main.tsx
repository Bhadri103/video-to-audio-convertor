import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Film, Music2, Download, Upload, X } from "lucide-react";
import { accept, audioName, validateVideo, type Format } from "./media";
import "./style.css";

function App() {
  const [file, setFile] = useState<File | null>(null),
    [format, setFormat] = useState<Format>("mp3"),
    [rate, setRate] = useState(192);
  const [result, setResult] = useState<{ url: string; name: string } | null>(
      null,
    ),
    [status, setStatus] = useState(""),
    [error, setError] = useState("");
  const [working, setWorking] = useState(false),
    [drag, setDrag] = useState(false);
  const active = useRef<AbortController | null>(null),
    picker = useRef<HTMLInputElement>(null);
  useEffect(() => () => active.current?.abort(), []);
  useEffect(
    () => () => {
      if (result) URL.revokeObjectURL(result.url);
    },
    [result],
  );
  function cancel() {
    active.current?.abort();
    active.current = null;
    setWorking(false);
    setStatus("Extraction canceled.");
  }
  function clearOutput() {
    setResult(null);
    setError("");
    setStatus("");
  }
  function select(next: File | null) {
    cancel();
    clearOutput();
    setFile(null);
    if (!next) return;
    try {
      validateVideo(next);
      setFile(next);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function run() {
    if (!file || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    clearOutput();
    setWorking(true);
    setStatus("Preparing converter…");
    try {
      if (typeof WebAssembly === "undefined" || typeof Worker === "undefined")
        throw new Error(
          "This browser does not support the local audio converter.",
        );
      const { extract } = await import("./convert");
      controller.signal.throwIfAborted();
      const blob = await extract(
        file,
        format,
        rate,
        controller.signal,
        setStatus,
      );
      controller.signal.throwIfAborted();
      setResult({
        url: URL.createObjectURL(blob),
        name: audioName(file.name, format),
      });
      setStatus("");
    } catch (e) {
      if (!controller.signal.aborted) {
        setError(
          e instanceof Error
            ? e.message
            : "Extraction failed. Please try again.",
        );
        setStatus("");
      }
    } finally {
      if (active.current === controller) {
        active.current = null;
        setWorking(false);
      }
    }
  }
  return (
    <div className="page">
      <header>
        <img src={import.meta.env.BASE_URL + "mark.svg"} alt="" />
        Clipsave
      </header>
      <main>
        <h1>Video to audio</h1>
        <input
          ref={picker}
          type="file"
          accept={accept}
          aria-label="Choose video file"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) select(f);
            e.target.value = "";
          }}
        />
        <section
          className={
            "zone" + (file ? " filled" : "") + (drag ? " dragging" : "")
          }
          aria-label="Video input"
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            const f = e.dataTransfer.files[0];
            if (f) select(f);
          }}
        >
          {file ? (
            <>
              <div className="selected">
                <Film />
                <div>
                  <strong>{file.name}</strong>
                </div>
                <button
                  className="remove"
                  aria-label="Remove video"
                  onClick={() => select(null)}
                >
                  <X size={18} />
                </button>
              </div>
            </>
          ) : (
            <>
              <button
                className="primary"
                onClick={() => picker.current?.click()}
              >
                <Upload size={16} /> Choose video
              </button>
            </>
          )}
        </section>
        {file && (
          <div className="settings">
            <label>
              Audio format
              <select
                disabled={working}
                value={format}
                onChange={(e) => {
                  clearOutput();
                  setFormat(e.target.value as Format);
                }}
              >
                <option value="mp3">MP3</option>
                <option value="m4a">M4A</option>
                <option value="wav">WAV</option>
              </select>
            </label>
            {format !== "wav" && (
              <label>
                Bitrate
                <select
                  disabled={working}
                  value={rate}
                  onChange={(e) => {
                    clearOutput();
                    setRate(Number(e.target.value));
                  }}
                >
                  {[64, 96, 128, 192, 256, 320].map((n) => (
                    <option key={n} value={n}>
                      {n} kbps
                    </option>
                  ))}
                </select>
              </label>
            )}
            {working ? (
              <button className="secondary" onClick={cancel}>
                Cancel
              </button>
            ) : result ? null : (
              <button className="primary" onClick={run}>
                <Music2 size={16} />
                Extract audio
              </button>
            )}
          </div>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {status && (
          <p className="status" role="status">
            {status}
          </p>
        )}
        {result && (
          <section className="player" aria-label="Extracted audio">
            <audio
              aria-label="Play extracted audio"
              controls
              preload="metadata"
              src={result.url}
            />
            <a className="primary" href={result.url} download={result.name}>
              <Download size={16} />
              Download {format.toUpperCase()}
            </a>
          </section>
        )}
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
