export const LIMIT = 48 * 1024 * 1024;
export const MAX_SECONDS = 600;
export type Format = "mp3" | "m4a" | "wav";
const extensions = ["mp4", "m4v", "mov", "webm", "mkv", "ogv", "avi"];
export const accept = extensions.map((ext) => "." + ext).join(",");
export function validateVideo(file: Pick<File, "name" | "size" | "type">) {
  if (!file.size) throw new Error("The selected file is empty.");
  if (file.size > LIMIT)
    throw new Error("Choose a video no larger than 48 MiB.");
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  if (!extensions.includes(ext) || file.type.startsWith("audio/"))
    throw new Error("Choose a supported video file.");
  return ext;
}
export function audioName(name: string, format: Format) {
  const stem =
    name
      .replace(/\.[^.]+$/, "")
      .replace(/[^\p{L}\p{N} ._-]/gu, "_")
      .slice(0, 100)
      .replace(/^[. ]+|[. ]+$/g, "") || "audio";
  return (
    (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(stem) ? "_" : "") +
    stem +
    "." +
    format
  );
}
