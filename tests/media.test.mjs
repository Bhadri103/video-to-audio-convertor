import test from "node:test";
import assert from "node:assert/strict";
import { validateVideo, audioName, LIMIT } from "../src/media.ts";
test("accept a supported video and limit extraction inputs", () => {
  const file = { name: "clip.MP4", type: "video/mp4", size: LIMIT };
  assert.equal(validateVideo(file), "mp4");
  for (const invalid of [
    { size: 0 },
    { size: LIMIT + 1 },
    { type: "audio/mp4" },
    { name: "text.txt" },
  ])
    assert.throws(() => validateVideo({ ...file, ...invalid }));
});
test("download names use the chosen audio extension", () => {
  assert.equal(audioName("my.clip.mov", "mp3"), "my.clip.mp3");
  assert.equal(audioName("CON.mov", "wav"), "_CON.wav");
  assert.equal(audioName("a/b.webm", "m4a"), "a_b.m4a");
});
