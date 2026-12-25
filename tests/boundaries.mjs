// Check the integration boundary separate from pixel checks on each browser.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 412, height: 850 },
    deviceScaleFactor: 2,
    hasTouch: true,
  });
  page.setDefaultTimeout(6000);
  let renders = 0;
  page.on("request", (request) => {
    if (request.url().endsWith("/renderer.js")) renders++;
  });
  await page.goto("http://127.0.0.1:4182/");
  await page.addScriptTag({ url: "http://127.0.0.1:4180/widget.js" });
  assert.equal(await page.locator("[data-buglens-widget]").count(), 1);
  assert.equal(renders, 0);
  console.log("PASS one widget after two script includes, renderer deferred");
  // Trigger a stylesheet failure only in the temporary capture document.
  await page.route("**/lab.css", (route) => route.abort());
  await page.locator("#capture").tap();
  await page.locator("#error").waitFor();
  assert.equal(await page.locator("iframe[data-buglens-ignore]").count(), 0);
  assert.ok(await page.locator("#capture").isEnabled());
  await page.unroute("**/lab.css");
  await page.locator("#capture").tap();
  await page.locator("dialog[open]").waitFor();
  assert.deepEqual(
    await page.locator("canvas").evaluate((c) => [c.width, c.height]),
    [824, 1700],
  );
  assert.equal(renders, 1);
  console.log(
    "PASS stylesheet error cleanup, retry and double-density capture",
  );
  await page.keyboard.press("Escape");
  await page.locator("dialog").waitFor({ state: "hidden" });
  await page.waitForFunction(
    () =>
      document
        .querySelector("[data-buglens-widget]")
        .shadowRoot.querySelector("canvas").width === 1,
  );
  console.log("PASS escape discards editor canvas");
  for (const file of ["widget", "renderer"]) {
    const data = await readFile("public/" + file + ".js");
    console.log(
      file,
      data.length,
      "bytes,",
      gzipSync(data).length,
      "gzip bytes",
    );
  }
} finally {
  await browser.close();
}
