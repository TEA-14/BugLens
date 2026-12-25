import "./build.mjs";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
const types = {
  ".js": "text/javascript",
  ".html": "text/html",
  ".css": "text/css",
  ".svg": "image/svg+xml",
};
for (const port of [4180, 4181, 4182]) {
  createServer(async (req, res) => {
    const path = new URL(req.url, "http://localhost").pathname;
    const name = path === "/" ? "index.html" : path.slice(1);
    if (!/^[\w.-]+$/.test(name) || !types[extname(name)])
      return res.writeHead(404).end();
    try {
      const data = await readFile("public/" + name);
      res.writeHead(200, {
        "Content-Type": types[extname(name)] + "; charset=utf-8",
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
      });
      res.end(data);
    } catch {
      res.writeHead(404).end();
    }
  }).listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
}
