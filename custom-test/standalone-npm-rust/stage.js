import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export function stageNativePackages(work) {
  const project = join(work, "package-app");
  const installed = join(project, "node_modules");
  mkdirSync(installed, { recursive: true });
  cpSync(new URL("src/", import.meta.url), join(project, "src"), { recursive: true });
  writeFileSync(join(project, "package.json"), '{"name":"scoped-native-app"}');
  for (const name of ["native-nineteen", "native-twentythree"]) {
    cpSync(new URL(`packages/${name}/`, import.meta.url), join(installed, name), { recursive: true });
  }
  return join(project, "src", "main.js");
}
