import { readFileSync } from "node:fs";
import { quotedString } from "./value-types.js";
import { iconBuildSources } from "./application-icon-build.js";
import { iconImageDependency } from "./application-icon-format.js";

export function nativeBuild(dependencies, icon) {
  const libraries = [...dependencies].flatMap(({ nativeLibrary }) => nativeLibrary ?? []);
  if (!libraries.length && !icon) return { assets: [] };
  const assets = new Map();
  const statements = [];
  if (icon) {
    const ico = icon.extension === ".ico";
    const filename = `jayess_app_icon${icon.extension}`;
    if (!ico) dependencies.add(iconImageDependency());
    assets.set(filename, icon.bytes);
    for (const source of iconBuildSources(ico)) assets.set(source.filename, source.source);
    statements.push(`    jayess_icon_build::embed(${quotedString(`src/${filename}`)});`);
  }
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
  const modules = icon ? "mod jayess_icon_build;\n" : "";
  assets.set(filename, `${modules}fn main() {\n${statements.join("\n")}\n}\n`);
  return { buildScript: `src/${filename}`, assets: [...assets] };
}
