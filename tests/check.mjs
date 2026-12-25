import { chromium } from "playwright";
import fs from "node:fs";
fs.mkdirSync("artifacts", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--disable-gpu"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1152, height: 780 },
  });
  page.on("console", (m) => console.log(m.text().slice(0, 160)));
  page.on("pageerror", console.log);
  await page.goto("http://127.0.0.1:4180");
  await page.screenshot({ path: "artifacts/site.png" });
  await page.locator("#capture").click();
  await page.locator("dialog[open]").waitFor({ timeout: 10000 });
  await page.screenshot({ path: "artifacts/editor.png" });
} finally {
  await browser.close();
}
