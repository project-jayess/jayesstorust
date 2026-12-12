import { cpSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

const repository = new URL("../../", import.meta.url);

export function stageLibrary(root) {
  const installed = join(root, "node_modules", "jayesstorust");
  for (const path of ["package.json", "src/standalone", "src/rust/json-validation-runtime.js",
    "src/rust/json-validation-lexemes.js", "src/rust/application-icon-build.js",
    "src/rust/application-icon-codec.js", "src/rust/application-icon-format.js", "src/rust/application-icon-resource.js",
    "src/rust/stream-copy-runtime.js"]) {
    const destination = join(installed, path);
    mkdirSync(dirname(destination), { recursive: true });
    cpSync(new URL(path, repository), destination, { recursive: true });
  }
}
