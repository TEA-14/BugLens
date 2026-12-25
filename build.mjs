import { build } from "esbuild";
import { readFile, writeFile, copyFile } from "node:fs/promises";
const result = await build({
  entryPoints: ["./widget.js"],
  write: false,
  bundle: true,
  format: "iife",
  minify: true,
  plugins: [
    {
      name: "widget",
      setup(b) {
        b.onResolve({ filter: /^\.\// }, ({ path }) => ({
          path,
          namespace: "widget",
        }));
        b.onLoad({ filter: /.*/, namespace: "widget" }, async ({ path }) => ({
          contents: await readFile("src/" + path, "utf8"),
          loader: path.endsWith(".css") ? "text" : "js",
        }));
      },
    },
  ],
});
await writeFile("public/widget.js", result.outputFiles[0].contents);
await copyFile(
  "node_modules/html2canvas/dist/html2canvas.esm.js",
  "public/renderer.js",
);
