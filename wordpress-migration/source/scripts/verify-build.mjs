import { access, readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../../wordpress-plugin/htdc-form-wizard", import.meta.url));
const dist = path.join(root, "dist");
const required = [
  "index.html",
  "htdc-logo.png",
  "spo-010-page-1.png",
  "spo-10a-page-1.png",
  "spo-010-blank.pdf",
  "spo-10a-blank.pdf",
  ".vite/manifest.json",
];

await Promise.all(required.map((file) => access(path.join(dist, file))));

const html = await readFile(path.join(dist, "index.html"), "utf8");
if (!/\.\/assets\//.test(html)) throw new Error("Built asset URLs must be relative for WordPress plugin hosting.");
if (/chatgptwrapper\.chatgpt\.site/.test(html)) throw new Error("The WordPress build must not depend on the Sites hostname.");

const assetFiles = await readdir(path.join(dist, "assets"));
const javascript = (await Promise.all(assetFiles
  .filter((file) => file.endsWith(".js"))
  .map((file) => readFile(path.join(dist, "assets", file), "utf8"))))
  .join("\n");

if (/ChatGPT Sites|chatgptwrapper\.chatgpt\.site/.test(javascript)) throw new Error("Sites-specific hosting language remains in the WordPress bundle.");
if (/fetch\(["']\/spo-|src:["']\/spo-|["']\/htdc-logo\.png/.test(javascript)) throw new Error("Root-relative wizard assets remain in the WordPress bundle.");
if (!/WordPress database/.test(javascript)) throw new Error("The WordPress privacy disclosure is missing from the bundle.");

console.log(`WordPress build verified (${required.length} required artifacts).`);
