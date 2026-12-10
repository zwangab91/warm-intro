// Bundles the game into one self-contained page: dist/index.html.
import { build } from "esbuild";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const out = await build({
  entryPoints: ["src/main.ts"], bundle: true, format: "iife", target: "es2020", minify: true,
  legalComments: "none", write: false, charset: "utf8",
});
const js = out.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const html = readFileSync("index.template.html", "utf8").replace("/*__BUNDLE__*/", () => js);
mkdirSync("dist", { recursive: true });
writeFileSync("dist/index.html", html);
console.log(`dist/index.html ${(html.length / 1024).toFixed(1)} KB (script ${(js.length / 1024).toFixed(1)} KB)`);
