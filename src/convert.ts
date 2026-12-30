import { FFmpeg } from "@ffmpeg/ffmpeg";
import coreURL from "@ffmpeg/core?url";
import wasmURL from "@ffmpeg/core/wasm?url";
import { MAX_SECONDS, validateVideo, type Format } from "./media";

export async function extract(
  file: File,
  format: Format,
  rate: number,
  signal: AbortSignal,
  status: (text: string) => void,
) {
  const input = "source." + validateVideo(file);
  const ff = new FFmpeg();
  const stop = () => ff.terminate();
  signal.addEventListener("abort", stop, { once: true });
  try {
    signal.throwIfAborted();
    status("Loading the audio converter…");
    await ff.load({ coreURL, wasmURL });
    status("Reading video tracks…");
    const bytes = new Uint8Array(await file.arrayBuffer());
    signal.throwIfAborted();
    await ff.writeFile(input, bytes);
    if (
      (await ff.ffprobe(
        [
          "-v",
          "error",
          "-show_entries",
          "format=duration:stream=codec_type:stream_disposition=attached_pic",
          "-of",
          "json",
          "-o",
          "tracks.json",
          input,
        ],
        20000,
      )) > 0
    )
      throw new Error("The video could not be read. Choose another file.");
    const tracks = JSON.parse(
      String(await ff.readFile("tracks.json", "utf8")),
    ) as {
      streams?: {
        codec_type: string;
        disposition?: { attached_pic?: number };
      }[];
      format?: { duration?: string };
    };
    if (
      !tracks.streams?.some(
        (s) => s.codec_type === "video" && !s.disposition?.attached_pic,
      )
    )
      throw new Error("This file does not contain a video track.");
    if (!tracks.streams.some((s) => s.codec_type === "audio"))
      throw new Error("This video does not contain an audio track.");
    const duration = Number(tracks.format?.duration);
    if (!Number.isFinite(duration) || duration <= 0)
      throw new Error("The video duration could not be verified.");
    if (duration > MAX_SECONDS)
      throw new Error("Choose a video no longer than 10 minutes.");
    status("Extracting audio…");
    const codec =
      format === "wav"
        ? ["-c:a", "pcm_s16le"]
        : ["-c:a", format === "mp3" ? "libmp3lame" : "aac", "-b:a", rate + "k"];
    const output = "audio." + format;
    if (
      (await ff.exec(
        [
          "-i",
          input,
          "-map",
          "0:a:0",
          "-vn",
          "-t",
          String(MAX_SECONDS),
          "-ac",
          "2",
          "-ar",
          "44100",
          ...codec,
          output,
        ],
        120000,
      )) !== 0
    )
      throw new Error(
        "Audio extraction failed. Try again or choose another video.",
      );
    const data = await ff.readFile(output);
    if (typeof data === "string" || !data.byteLength)
      throw new Error("The converter returned an empty audio file.");
    return new Blob([new Uint8Array(data).buffer], {
      type:
        format === "mp3"
          ? "audio/mpeg"
          : format === "wav"
            ? "audio/wav"
            : "audio/mp4",
    });
  } finally {
    signal.removeEventListener("abort", stop);
    ff.terminate();
  }
}
