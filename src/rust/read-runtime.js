import { readFileSync } from "node:fs";

export function readRuntime(dependencies, additional = []) {
  const modules = new Map();
  const sources = [...[...dependencies].flatMap(({ support }) => support ?? []), ...additional];
  for (const { module, source, text } of sources) {
    modules.set(module, text ?? readFileSync(source, "utf8"));
  }
  return modules;
}
