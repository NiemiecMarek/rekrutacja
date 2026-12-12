/**
 * Runner testów logiki (Faza 5) — bez nowych zależności:
 * kompilacja TS do CJS (tsc z repo, --ignoreConfig) i uruchomienie node.
 * Użycie: `npm test`.
 */
import { execFileSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const outDir = path.join(root, ".test-build");

rmSync(outDir, { recursive: true, force: true });

const tscArgs = [
  path.join("tests", "logic.test.ts"),
  "--ignoreConfig",
  "--module", "commonjs",
  "--target", "es2022",
  "--esModuleInterop",
  "--skipLibCheck",
  "--types", "node",
  "--outDir", outDir,
];

console.log("Kompilacja testów (tsc → CJS)…");
execFileSync("npx", ["tsc", ...tscArgs], { cwd: root, stdio: "inherit" });

// Repo jest ESM ("type": "module") — build CJS musi mieć własny manifest.
writeFileSync(path.join(outDir, "package.json"), '{ "type": "commonjs" }\n');

console.log("\nUruchamianie testów…");
execFileSync(process.execPath, [path.join(outDir, "tests", "logic.test.js")], {
  cwd: root,
  stdio: "inherit",
});