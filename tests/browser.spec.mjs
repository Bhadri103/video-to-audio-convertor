import { test, expect } from "@playwright/test";
import fs from "node:fs/promises";
test("local video becomes playable, downloadable audio in each format", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  for (const width of [
    320, 360, 375, 390, 414, 430, 480, 600, 768, 820, 1024, 1280, 1440, 1920,
  ]) {
    await page.setViewportSize({ width, height: 800 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await expect(page.getByRole("textbox")).toHaveCount(0);
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Choose video" }).click();
  await (await chooser).setFiles("tests/fixtures/rain.mp4");
  await page.setViewportSize({ width: 320, height: 800 });
  for (const format of ["mp3", "m4a", "wav"]) {
    await page.getByLabel("Audio format").selectOption(format);
    if (format !== "wav") await page.getByLabel("Bitrate").selectOption("128");
    await page.getByRole("button", { name: "Extract audio" }).click();
    const audio = page.getByLabel("Play extracted audio");
    await expect(audio).toBeVisible({ timeout: 60000 });
    await audio.evaluate(async (player) => {
      await player.play();
      player.pause();
      player.currentTime = 0.3;
    });
    expect(await audio.evaluate((player) => player.duration)).toBeGreaterThan(
      0.8,
    );
    const event = page.waitForEvent("download");
    await page
      .getByRole("link", { name: "Download " + format.toUpperCase() })
      .click();
    const item = await event;
    expect(item.suggestedFilename()).toBe("rain." + format);
    const bytes = await fs.readFile(await item.path());
    expect(bytes.length).toBeGreaterThan(1000);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
  }
  await page.getByRole("button", { name: "Remove video" }).click();
  await expect(page.locator("audio")).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("rejects invalid files and supports cancel and retry", async ({
  page,
}) => {
  await page.goto("/");
  const picker = page.getByLabel("Choose video file");
  await picker.setInputFiles({
    name: "file.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("bad"),
  });
  await expect(page.getByRole("alert")).toContainText("supported video");
  await picker.setInputFiles("tests/fixtures/rain.webm");
  await page.route("**/*.wasm", async (route) => {
    await new Promise((ok) => setTimeout(ok, 400));
    await route.continue().catch(() => {});
  });
  await page.getByRole("button", { name: "Extract audio" }).click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("status")).toContainText("canceled");
  await page.getByRole("button", { name: "Extract audio" }).click();
  await expect(page.locator("audio")).toBeVisible({ timeout: 60000 });
});
