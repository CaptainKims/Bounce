import * as esbuild from "esbuild";
import * as fs from "fs";
import * as path from "path";

const uiHtmlPath = path.resolve("dist/ui.html");
const outfile = path.resolve("dist/main.js");

if (!fs.existsSync(uiHtmlPath)) {
  console.error(
    "dist/ui.html not found. Run `npm run build:ui` before building main.",
  );
  process.exit(1);
}

const html = fs.readFileSync(uiHtmlPath, "utf8");

await esbuild.build({
  entryPoints: ["src/main/plugin.ts"],
  bundle: true,
  outfile,
  target: "es2017",
  format: "iife",
  platform: "neutral",
  mainFields: ["main", "module"],
  conditions: ["import", "module", "default"],
  alias: {
    "matter-js": path.resolve("node_modules/matter-js/build/matter.js"),
  },
  define: {
    __html__: JSON.stringify(html),
  },
});

console.log("Built", outfile);
