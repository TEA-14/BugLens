import { chromium, firefox, webkit } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PNG } from "pngjs";
fs.mkdirSync("artifacts", { recursive: true });
const options = {
  chrome: [chromium, { channel: "chrome" }],
  msedge: [chromium, { channel: "msedge" }],
  firefox: [firefox, {}],
  webkit: [webkit, {}],
};
const selected = process.argv.length > 2 ? process.argv.slice(2) : ["chrome"];
const pixel = (png, x, y) =>
  png.data
    .subarray((y * png.width + x) * 4, (y * png.width + x) * 4 + 3)
    .toString("hex");
const count = (png, color) => {
  let n = 0;
  for (let i = 0; i < png.data.length; i += 4)
    if (png.data.readUInt32BE(i) === color) n++;
  return n;
};
async function scenario(browser, name, port, mobile) {
  const width = mobile ? 390 : 1200,
    height = mobile ? 844 : 800;
  const context = await browser.newContext({
    viewport: { width, height },
    acceptDownloads: true,
    hasTouch: mobile,
  });
  const page = await context.newPage();
  const key = name + "-" + port + (mobile ? "-mobile" : "");
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (r.method() !== "GET" || !r.url().startsWith("http://127.0.0.1:"))
      errors.push(r.method() + " " + r.url().slice(0, 40));
  });
  page.setDefaultTimeout(8500);
  try {
    await page.goto("http://127.0.0.1:" + port + "/");
    if (port === 4181) await page.locator("main button").click();
    if (port === 4182)
      await page.locator("input[type=password]").fill("synthetic-only");
    const started = performance.now();
    if (mobile) await page.locator("#capture").tap();
    else await page.locator("#capture").click();
    await page.locator("dialog[open]").waitFor();
    const elapsed = Math.round(performance.now() - started);
    const c = page.locator("canvas");
    async function snapshot(tag) {
      const png = Buffer.from(
        await c.evaluate((el) => el.toDataURL().split(",")[1]),
        "base64",
      );
      fs.writeFileSync("artifacts/" + key + tag + ".png", png);
      return PNG.sync.read(png);
    }
    const raw = await snapshot("");
    assert.equal(raw.width, width);
    assert.equal(raw.height, height);
    assert.equal(pixel(raw, 2, 2), "181827");
    if (port === 4180)
      assert.ok(count(raw, 0xffa23bff) > 200, "tent illustration missing");
    if (port === 4181)
      assert.ok(count(raw, 0x22464eff) > 200, "analytics SVG missing");
    if (port === 4182) {
      assert.match(
        await page.locator("#meta").innerText(),
        /5 masked.*1 omitted/,
      );
      assert.ok(count(raw, 0x182132ff) > 20000, "missing privacy masks");
      assert.equal(count(raw, 0xfff4cfff), 0, "private block visible");
      assert.equal(
        await page.locator("input[type=password]").inputValue(),
        "synthetic-only",
      );
      for (const field of await page
        .locator("main input,main textarea,[data-private]")
        .all()) {
        const rect = await field.boundingBox();
        const py = Math.floor(rect.y + rect.height / 2);
        if (py < height)
          assert.equal(
            pixel(raw, Math.floor(rect.x + rect.width / 2), py),
            "182132",
            "field center is not masked",
          );
      }
    }
    const box = await c.boundingBox();
    const draw = async (tool, x, y, u, v) => {
      await page.getByRole("button", { name: tool, exact: true }).click();
      await page.mouse.move(box.x + box.width * x, box.y + box.height * y);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * u, box.y + box.height * v, {
        steps: 5,
      });
      await page.mouse.up();
    };
    await draw("Box", 0.07, 0.11, 0.36, 0.24);
    await page.locator("[data-tool=Text]").click();
    await page.locator("#label").fill("Check this section");
    if (mobile) await c.tap({ position: { x: 45, y: 100 } });
    else await c.click({ position: { x: 200, y: 185 } });
    assert.equal(await page.locator("#label").inputValue(), "");
    await page.locator("[data-tool=Arrow]").click();
    await draw("Arrow", 0.47, 0.31, 0.32, 0.19);
    await page.getByRole("button", { name: "Blue" }).click();
    await draw("Pen", 0.3, 0.4, 0.4, 0.5);
    await page.locator("#undo").click();
    await draw("Hide", 0.6, 0.55, 0.8, 0.75);
    const download = page.waitForEvent("download");
    await page.locator("#save").click();
    const path = "artifacts/" + key + "-annotated.png";
    await (await download).saveAs(path);
    const png = PNG.sync.read(fs.readFileSync(path));
    assert.equal(
      pixel(png, Math.round(width * 0.7), Math.round(height * 0.65)),
      "101828",
    );
    assert.ok(count(png, 0x151828ff) > 180, "text label missing");
    assert.ok(count(png, 0xff493bff) > 300, "drawing lost");
    assert.equal(count(png, 0x3568ffff), 0, "undo failed");
    await page.locator("#clear").click();
    assert.ok(await page.locator("#undo").isDisabled());
    await page.locator("#close").click();
    if (port === 4182) {
      await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
      const top = await page.evaluate(() => scrollY);
      assert.ok(top > 0);
      await page.locator("#capture").click();
      await page.locator("dialog[open]").waitFor();
      const bottom = await snapshot("-scrolled");
      assert.ok(count(bottom, 0xcdd4deff) > 5000, "frame placeholder missing");
      assert.equal(count(bottom, 0xfff1b8ff), 0, "frame pixels visible");
      assert.equal(await page.evaluate(() => scrollY), top);
    }
    assert.deepEqual(errors, []);
    console.log("PASS", key, elapsed + "ms");
  } catch (e) {
    console.log("FAIL", key, e.message.slice(0, 240), errors.slice(0, 2));
    await page.screenshot({ path: "artifacts/" + key + "-failure.png" });
    process.exitCode = 1;
  } finally {
    await context.close();
  }
}
for (const name of selected) {
  const [engine, settings] = options[name];
  const browser = await engine.launch(settings);
  try {
    for (const port of [4180, 4181, 4182])
      for (const mobile of [false, true])
        await scenario(browser, name, port, mobile);
  } finally {
    await browser.close();
  }
}
