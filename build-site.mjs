// Builds the demo site for an address with a folder in it, such as
// https://<account>.github.io/Podcast-app/. The app's own files stay as they
// are: the folder is added while building.
// Run from the app folder:  node demo/build-site.mjs /Podcast-app/ <output folder>
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const [base, outDir] = process.argv.slice(2);
if (!/^\/.+\/$/.test(base ?? "") || !outDir)
  throw Error("Usage: node demo/build-site.mjs /Folder/ <output folder>");
const folder = base.slice(0, -1);
const { build } = await import(
  pathToFileURL(path.resolve("node_modules/vite/dist/node/index.js"))
);

// Every replacement must be found, so a change in the app can't break the site silently.
const exact = {
  "src/app/router.tsx": [
    [
      "createRouter({ routeTree })",
      `createRouter({ routeTree, basepath: "${folder}" })`,
    ],
  ],
  "src/flows/_mocks/launchAssets.ts": [
    ["/^\\/(?:media", `/^\\${folder}\\/(?:media`],
  ],
  "src/shared/hooks/useShare.ts": [
    ["new URL(path, window", `new URL("${folder}" + path, window`],
    [
      "= window.location.pathname",
      `= window.location.pathname.slice(${folder.length})`,
    ],
  ],
  "src/shared/ui/screenTransition.ts": [
    [
      "= window.location.pathname;",
      `= window.location.pathname.slice(${folder.length}) || "/";`,
    ],
  ],
};
const done = new Set();
const siteFolder = {
  name: "site-folder",
  enforce: "pre",
  transform(code, id) {
    const file = path.relative(process.cwd(), id.split("?")[0]);
    if (!/^(src|demo)\//.test(file)) return;
    let next = code.replace(
      /(["'`])\/(media|brand|placeholder)\//g,
      `$1${folder}/$2/`,
    );
    for (const [from, to] of exact[file] ?? []) {
      if (!next.includes(from)) throw Error(`${file}: "${from}" not found`);
      next = next.replace(from, to);
      done.add(file);
    }
    if (next !== code) return { code: next, map: null };
  },
};

await build({
  base,
  build: { outDir, emptyOutDir: true },
  plugins: [siteFolder],
  logLevel: "warn",
});
for (const file of Object.keys(exact))
  if (!done.has(file)) throw Error(`${file} was not built`);

const manifest = path.join(outDir, "manifest.webmanifest");
fs.writeFileSync(
  manifest,
  fs
    .readFileSync(manifest, "utf8")
    .replace(/"(id|start_url|scope|src)": "\//g, `"$1": "${base}`),
);
// GitHub Pages serves 404.html for inner pages opened directly: the app takes over.
fs.copyFileSync(path.join(outDir, "index.html"), path.join(outDir, "404.html"));
fs.writeFileSync(path.join(outDir, ".nojekyll"), "");
console.log(`Site for ${base} is in ${outDir}`);
