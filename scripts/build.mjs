/**
 * Construit dist/santezig-autonome.html : un seul fichier, ouvrable d'un
 * double-clic (file://), sans serveur. JS regroupé et minifié par esbuild,
 * CSS et polices intégrés.
 *   npm install && npm run build
 */
import { build } from "esbuild";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const p = (...s) => join(root, ...s);

const js = await build({
  entryPoints: [p("assets/js/app.js")],
  bundle: true,
  minify: true,
  format: "iife",
  target: ["es2020"],
  write: false,
  legalComments: "none",
});

let css = await readFile(p("assets/css/main.css"), "utf8");
// Polices intégrées en base64.
const fontRefs = [...new Set([...css.matchAll(/url\("\.\.\/fonts\/([^"]+)"\)/g)].map((m) => m[1]))];
for (const file of fontRefs) {
  const b64 = (await readFile(p("assets/fonts", file))).toString("base64");
  css = css.replaceAll(`url("../fonts/${file}")`, `url(data:font/woff2;base64,${b64})`);
}
const cssMin = (await build({ stdin: { contents: css, loader: "css" }, minify: true, write: false })).outputFiles[0].text;
const iconSvg = await readFile(p("assets/icons/icon.svg"), "utf8");

let html = await readFile(p("index.html"), "utf8");
html = html
  .replace(/\s*<link rel="preload"[^>]+>/g, "")
  .replace(/\s*<link rel="manifest"[^>]+>/, "")
  .replace(/\s*<link rel="apple-touch-icon"[^>]+>/, "")
  .replace(/<link rel="icon"[^>]+>/, `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(iconSvg)}">`)
  .replace(/<link rel="stylesheet" href="assets\/css\/main\.css">/, () => `<style>${cssMin}</style>`)
  .replace(/<script type="module" src="assets\/js\/app\.js"><\/script>/, "")
  .replace("</body>", () => `<script>${js.outputFiles[0].text.replace(/<\/script/gi, "<\\/script")}</script>\n</body>`);

await mkdir(p("dist"), { recursive: true });
await writeFile(p("dist/santezig-autonome.html"), html);
console.log(`dist/santezig-autonome.html : ${(html.length / 1024).toFixed(0)} Ko`);
