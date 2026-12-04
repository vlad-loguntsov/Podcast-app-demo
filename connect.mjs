// Connects the demo pack to the app: links public/media to demo/media.
// Run once from the app folder:  node demo/connect.mjs
import fs from "node:fs";
import path from "node:path";

const link = path.resolve("public/media");
const media = path.resolve("demo/media");
if (!fs.existsSync("demo/content.json"))
  throw Error("Run this from the app folder.");
if (fs.existsSync(link)) console.log("public/media is already there.");
else {
  const windows = process.platform === "win32";
  fs.symlinkSync(
    windows ? media : path.relative("public", media),
    link,
    windows ? "junction" : "dir",
  );
  console.log("Demo content connected.");
}
