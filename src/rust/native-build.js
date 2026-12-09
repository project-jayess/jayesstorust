import { readFileSync } from "node:fs";
import { quotedString } from "./value-types.js";

export function nativeBuild(dependencies) {
  const libraries = [...dependencies].flatMap(({ nativeLibrary }) => nativeLibrary ?? []);
  if (!libraries.length) return { assets: [] };
  const assets = new Map();
  const statements = [];
  for (const { name, files } of libraries) {
    const compiler = ["cc::Build::new()"];
    for (const { filename, source, compile } of files) {
      if (!/^[a-zA-Z0-9_.-]+$/u.test(filename) || filename === "." || filename === "..") {
        throw new Error("Invalid bundled native filename");
      }
      assets.set(filename, readFileSync(source));
      const path = `src/${filename}`;
      statements.push(`    println!(${quotedString(`cargo:rerun-if-changed=${path}`)});`);
      if (compile) compiler.push(`.file(${quotedString(path)})`);
    }
    compiler.push(`.compile(${quotedString(name)});`);
    statements.push(`    ${compiler.join("")}`);
  }
  const filename = "jayess_native_build.rs";
  assets.set(filename, `fn main() {\n${statements.join("\n")}\n}\n`);
  return { buildScript: `src/${filename}`, assets: [...assets] };
}
