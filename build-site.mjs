// Builds the demo site for an address with a folder in it, such as
// https://<account>.github.io/Podcast-app/. The app's own files stay as they
// are: the folder is added while building.
// Run from the app folder:  node demo/build-site.mjs /Podcast-app/ <output folder>
import { createHash } from "node:crypto";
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

// The icon library ships every icon in six weights. The app draws two; the
// default one stays too.
const icons = { files: 0 };
const iconWeights = {
  name: "icon-weights",
  enforce: "pre",
  transform(code, id) {
    if (!/@phosphor-icons\/react\/dist\/defs\//.test(id)) return;
    const next = code.replace(
      /\n {2}\[\n {4}"(?:duotone|light|thin)",\n[\s\S]*?\n {2}\],?(?=\n)/g,
      "",
    );
    if (next !== code) icons.files++;
    return { code: next, map: null };
  },
};

await build({
  base,
  build: { outDir, emptyOutDir: true },
  plugins: [siteFolder, iconWeights],
  logLevel: "warn",
});
for (const file of Object.keys(exact))
  if (!done.has(file)) throw Error(`${file} was not built`);
if (!icons.files) throw Error("The icon library has changed: no weights found");

const site = path.join(import.meta.dirname, "site");
const manifestFile = path.join(outDir, "manifest.webmanifest");
const manifest = JSON.parse(
  fs
    .readFileSync(manifestFile, "utf8")
    .replace(/"(id|start_url|scope|src)": "\//g, `"$1": "${base}`),
);
// Chrome shows these in its install window.
const shot = (name, sizes, form_factor) => ({
  src: `${base}screenshots/${name}.webp`,
  sizes,
  type: "image/webp",
  form_factor,
});
manifest.screenshots = [
  ...["home", "player", "team"].map((name) => shot(name, "780x1688", "narrow")),
  shot("computer", "1280x800", "wide"),
];
fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2));
fs.cpSync(path.join(site, "screenshots"), path.join(outDir, "screenshots"), {
  recursive: true,
});

// The cache gets a new version when any file of the site changes.
const hash = createHash("sha256");
for (const name of fs.readdirSync(outDir, { recursive: true }).sort()) {
  const file = path.join(outDir, name);
  if (fs.statSync(file).isFile())
    hash.update(name).update(fs.readFileSync(file));
}
const version = `podcast-demo-${hash.digest("hex").slice(0, 12)}`;
const part = (name) => fs.readFileSync(path.join(site, name), "utf8");
fs.writeFileSync(
  path.join(outDir, "sw.js"),
  part("sw.js").replace("__VERSION__", version),
);
const font = fs
  .readdirSync(path.join(outDir, "assets"))
  .find((name) => /-latin-wght.+\.woff2$/.test(name));
const index = path.join(outDir, "index.html");
const preload = `<link rel="preload" as="font" type="font/woff2" crossorigin href="${base}assets/${font}" />`;
fs.writeFileSync(
  index,
  fs
    .readFileSync(index, "utf8")
    .replace("</head>", `  ${font ? preload : ""}\n  </head>`)
    .replace(
      "</body>",
      () => `${part("install.html").replace("__BASE__", base)}  </body>`,
    ),
);
// GitHub Pages serves 404.html for inner pages opened directly: the app takes over.
fs.copyFileSync(path.join(outDir, "index.html"), path.join(outDir, "404.html"));
fs.writeFileSync(path.join(outDir, ".nojekyll"), "");
console.log(`Site for ${base} is in ${outDir}`);
