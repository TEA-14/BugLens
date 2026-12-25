import "../build.mjs";
import { build } from "esbuild";
import { readFile, writeFile, copyFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
const preview = process.argv.includes("--static");
const out = preview ? "artifacts/pages" : "api/wwwroot";
await mkdir(out, { recursive: true });
const result = await build({
  entryPoints: ["./dashboard/App.tsx"],
  write: false,
  bundle: true,
  minify: true,
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
  plugins: [
    {
      name: "project-files",
      setup(b) {
        b.onResolve({ filter: /.*/ }, (args) => {
          const resolve = createRequire(
            args.importer || path.resolve("package.json"),
          ).resolve;
          const file = args.path;
          return {
            path: resolve(
              file.startsWith(".") && !path.extname(file) ? file + ".ts" : file,
            ),
            namespace: "project",
          };
        });
        b.onLoad(
          { filter: /.*/, namespace: "project" },
          async ({ path: file }) => ({
            contents: await readFile(file),
            loader: file.endsWith(".tsx")
              ? "tsx"
              : file.endsWith(".ts")
                ? "ts"
                : "js",
          }),
        );
      },
    },
  ],
});
await writeFile(out + "/app.js", result.outputFiles[0].contents);
for (const f of ["index.html", "demo.html"]) {
  const html = await readFile("dashboard/" + f, "utf8");
  await writeFile(
    out + "/" + f,
    preview ? html.replace("<html lang", "<html data-static lang") : html,
  );
}
for (const f of ["app.css", "demo.js"])
  await copyFile("dashboard/" + f, out + "/" + f);
for (const f of [
  "widget.js",
  "renderer.js",
  "lab.css",
  "trail.svg",
  "gear0.svg",
  "gear1.svg",
  "gear2.svg",
  "html2canvas-LICENSE.txt",
])
  await copyFile("public/" + f, out + "/" + f);
const shop = await readFile("public/lab.js", "utf8");
await writeFile(
  out + "/store.js",
  shop
    .replace(/const tab =[\s\S]*?if \(tab === 0\)/, "if (true)")
    .replaceAll('src="/', 'src="'),
);
await copyFile("examples/feedback-example.png", out + "/preview.png");
