import { chromium } from "playwright";
import { createServer } from "node:http";
import fs from "node:fs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const home = process.env.TEST_URL || "http://127.0.0.1:4195/";
const guestOnly = process.argv.includes("--demo");
const base = new URL(home).origin;
const browser = await chromium.launch({ channel: "chrome" });
fs.mkdirSync("artifacts", { recursive: true });
const requests = [];
const mock = createServer(async (req, res) => {
  if (req.headers.authorization !== "Bearer demo_local_token")
    return res.writeHead(401).end();
  res.setHeader("Content-Type", "application/json");
  if (req.url === "/repos/example/testing")
    return res.end(
      JSON.stringify({
        has_issues: true,
        archived: false,
        permissions: { push: true },
      }),
    );
  if (req.url !== "/repos/example/testing/issues")
    return res.writeHead(404).end();
  let text = "";
  for await (const chunk of req) text += chunk;
  requests.push(JSON.parse(text));
  res.writeHead(201).end('{"number":14}');
});
async function tab(width = 1240) {
  const ctx = await browser.newContext({ viewport: { width, height: 840 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(12000);
  page.on("pageerror", (e) => console.error("Page error", e.message));
  return page;
}
async function submit(page, title) {
  await page.locator("#capture").click();
  await page.locator("#report").click();
  await page.locator("input[name=title]").fill(title);
  await page
    .locator("textarea[name=description]")
    .fill("The label is clipped at smaller widths.");
  await page.getByText("Send report", { exact: true }).click();
}
async function guest() {
  const page = await tab(390);
  await page.goto(home);
  await page.getByText(/Try the demo/).waitFor();
  await page.screenshot({
    path: "artifacts/mobile-landing.png",
    fullPage: true,
  });
  await page.getByText(/Try the demo/).click();
  await submit(page, "Check the shopping bag");
  await page.locator(".report img").waitFor();
  await page.waitForFunction(
    () => document.querySelector(".report img")?.naturalWidth > 0,
  );
  await page.locator(".report select").selectOption("Resolved");
  await page.locator("aside small").filter({ hasText: "Resolved" }).waitFor();
  await page.reload();
  await page.locator("aside small").filter({ hasText: "Resolved" }).waitFor();
  await page.screenshot({ path: "artifacts/mobile-inbox.png", fullPage: true });
  await page.getByText("End demo").click();
  await page.getByText(/Try the demo/).waitFor();
  console.log("PASS guest capture → send → resolve → reload → end demo");
}
async function api(
  page,
  path,
  method = "GET",
  body,
  expected = 200,
  extra = {},
) {
  const res = await page.request.fetch(base + "/api/" + path, {
    method,
    data: body,
    headers: { "X-BugLens": "1", ...extra },
  });
  assert.equal(
    res.status(),
    expected,
    path + " " + res.status() + " expected " + expected,
  );
  return res.json().catch(() => null);
}
async function developer() {
  const owner = await tab(),
    other = await tab();
  const credentials = {
    email: randomUUID() + "@example.test",
    password: randomUUID(),
  };
  await owner.goto(home);
  await owner.getByText("Create account").waitFor();
  await owner.screenshot({ path: "artifacts/landing.png" });
  await owner.getByText("Create account").click();
  await owner.locator("[name=email]").fill(credentials.email);
  await owner.locator("[name=password]").fill(credentials.password);
  await owner.locator("form .primary").click();
  await owner.locator("[name=name]").fill("Test shop");
  await owner.locator("[name=origin]").fill("http://127.0.0.1:4183");
  await owner.getByText("Create project").click();
  const snippet = await owner.locator("pre").innerText();
  const id = snippet.match(/data-project-id="([^"]+)"/)[1];
  const project = "projects/" + id;
  const token = "demo_local_token";
  await owner.locator("[name=repo]").fill("example/testing");
  await owner.locator("[name=token]").fill(token);
  await owner.getByText("Connect repository").click();
  await owner.getByText("Disconnect").waitFor();
  assert.ok(!JSON.stringify(await api(owner, "me")).includes(token));
  await api(owner, "logout", "POST", {}, 204);
  await api(
    owner,
    "login",
    "POST",
    { ...credentials, password: "wrong-password" },
    401,
  );
  await api(owner, "login", "POST", credentials);
  await api(other, "register", "POST", {
    ...credentials,
    email: randomUUID() + "@example.test",
  });
  await api(other, project + "/reports", "GET", undefined, 404);
  await api(other, project, "DELETE", undefined, 404);
  await api(other, project + "/github", "PUT", { repo: "", token: "" }, 404);
  console.log(
    "PASS registration, login, invalid password, project setup, owner isolation",
  );
  const visitor = await tab();
  const host = createServer((req, res) => {
    const url = new URL(req.url, "http://127.0.0.1:4180");
    if (url.pathname !== "/") {
      if (!/^\/[\w-]+\.(css|js|svg)$/.test(url.pathname)) return res.writeHead(404).end();
      const mime = {css:"text/css",js:"text/javascript",svg:"image/svg+xml"};
      res.setHeader("Content-Type",mime[url.pathname.split(".").pop()]);
      return res.end(fs.readFileSync("public"+url.pathname));
    }
    res.setHeader("Content-Type", "text/html");
    res.end(
      fs
        .readFileSync("public/index.html", "utf8")
        .replace(
          /<script defer src="[^"]+widget.js"><\/script>/,
          snippet.replace(" defer", ' defer data-diagnostics="true"'),
        ),
    );
  });
  host.listen(4183, "127.0.0.1").unref();
  await visitor.goto("http://127.0.0.1:4183/?secret=hidden");
  await visitor.evaluate(() =>
    window.dispatchEvent(
      new ErrorEvent("error", { error: new TypeError("PRIVATE"), lineno: 37 }),
    ),
  );
  await visitor.locator("#capture").click();
  await visitor.locator("#report").click();
  await visitor.locator("input[name=title]").fill("Missing icon");
  await visitor
    .locator("textarea[name=description]")
    .fill("Fix this for @team");
  await visitor.locator("input[name=share]").check();
  const req = visitor.waitForRequest(
    (r) => r.method() === "POST" && r.url().includes("collect"),
  );
  await visitor.getByText("Send report").click();
  const body = (await req).postDataJSON();
  await visitor.getByText(/Report sent/).waitFor();
  assert.equal(body.path, "/");
  assert.equal(body.errors, "TypeError at line 37");
  const headers = { Origin: "http://127.0.0.1:4183" };
  await api(visitor, "collect/" + id, "POST", body, 200, headers);
  await api(visitor, "collect/" + id, "POST", body, 403, {
    Origin: "https://wrong.example",
  });
  await api(
    visitor,
    "collect/" + id,
    "POST",
    { ...body, image: "YQ==" },
    400,
    headers,
  );
  const rows = await api(owner, project + "/reports");
  assert.equal(rows.length, 1);
  assert.ok(!("image" in rows[0]));
  const report = "reports/" + rows[0].id;
  await api(visitor, report + "/image", "GET", undefined, 401);
  await api(other, report + "/image", "GET", undefined, 404);
  await api(other, report, "GET", undefined, 404);
  await api(other, report, "PATCH", { status: "Resolved" }, 404);
  await api(other, report + "/github", "POST", {}, 409);
  await api(owner, report, "PATCH", { status: "bad" }, 400);
  console.log(
    "PASS cross-origin widget, opted diagnostics, redaction, idempotency, origin, image and access checks",
  );
  await owner.goto(home);
  await owner.locator(".report img").waitFor();
  await owner.getByRole("searchbox").fill("absent");
  await owner.getByText("No matches").waitFor();
  await owner.getByRole("searchbox").fill("Missing");
  await owner.locator(".report select").selectOption("In progress");
  await owner
    .locator("aside small")
    .filter({ hasText: "In progress" })
    .waitFor();
  await owner.screenshot({ path: "artifacts/inbox.png" });
  owner.on("dialog", (dialog) => dialog.accept());
  await owner.getByText("Create GitHub issue").click();
  await owner.getByText(/View GitHub issue/).waitFor();
  await api(owner, report + "/github", "POST", {}, 409);
  assert.equal(requests.length, 1);
  assert.ok(
    !JSON.stringify(requests).includes("PRIVATE") &&
      !requests[0].body.includes("@team"),
  );
  assert.equal(requests[0].title, "Missing icon");
  console.log(
    "PASS search, status, queued issue delivery and duplicate guard with simulated GitHub",
  );
  const times = [];
  for (let i = 0; i < 55; i++) {
    const start = performance.now();
    const res = await owner.request.get(base + "/api/" + project + "/reports");
    assert.equal(res.status(), 200);
    if (i >= 5) times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  console.log(
    "50 warm list reads, one report, milliseconds p50",
    times[24].toFixed(2),
    "p95",
    times[47].toFixed(2),
  );
  await api(owner, project + "/github", "PUT", { repo: "", token: "" }, 204);
  await api(owner, project, "DELETE", undefined, 204);
  await api(owner, report + "/image", "GET", undefined, 404);
  console.log("PASS disconnect, deletion and screenshot cleanup");
}
try {
  if (!guestOnly) {
    mock.listen(4196, "127.0.0.1");
    await developer();
  }
  await guest();
} finally {
  mock.close();
  await browser.close();
}
