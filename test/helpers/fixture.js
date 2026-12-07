import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const cargoAvailable = spawnSync("cargo", ["--version"]).status === 0;
const temporary = fileURLToPath(new URL("../../temp/", import.meta.url));

export function fixture(t, source) {
  mkdirSync(temporary, { recursive: true });
  const root = mkdtempSync(join(temporary, "compiler-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  function write(relativePath, contents) {
    const filename = join(root, relativePath);
    mkdirSync(dirname(filename), { recursive: true });
    writeFileSync(filename, contents);
    return filename;
  }
  return { entry: write("entry.js", source), output: join(root, "generated project"), write };
}
