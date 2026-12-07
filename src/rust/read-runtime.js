import { readFileSync } from "node:fs";

export function readRuntime(dependencies, additional = []) {
  const modules = new Map();
  const sources = [...[...dependencies].flatMap(({ support }) => support ?? []), ...additional];
  for (const { module, source } of sources) {
    modules.set(module, readFileSync(source, "utf8"));
  }
  return modules;
}
