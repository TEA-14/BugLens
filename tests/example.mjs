import { chromium } from "playwright";
import fs from "node:fs";
fs.mkdirSync("artifacts", { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 860 },
  });
  await page.goto("http://127.0.0.1:4180");
  await page.locator("#capture").click();
  const canvas = page.locator("canvas");
  await canvas.waitFor();
  const drag = async (tool, x, y, u, v) => {
    await page.locator("[data-tool=" + tool + "]").click();
    const rect = await canvas.boundingBox();
    await page.mouse.move(
      rect.x + (x * rect.width) / 1280,
      rect.y + (y * rect.height) / 860,
    );
    await page.mouse.down();
    await page.mouse.move(
      rect.x + (u * rect.width) / 1280,
      rect.y + (v * rect.height) / 860,
      { steps: 6 },
    );
    await page.mouse.up();
  };
  await drag("Box", 1118, 84, 1231, 143);
  await drag("Arrow", 982, 210, 1140, 147);
  await page.locator("[data-tool=Text]").click();
  await page.locator("#label").fill("Could we make this button larger?");
  const rect = await canvas.boundingBox();
  await canvas.click({
    position: { x: (531 * rect.width) / 1280, y: (212 * rect.height) / 860 },
  });
  await page.locator("[data-tool=Arrow]").click();
  await page.screenshot({ path: "artifacts/annotating.png" });
  const pending = page.waitForEvent("download");
  await page.locator("#save").click();
  await (await pending).saveAs("artifacts/feedback-example.png");
} finally {
  await browser.close();
}
