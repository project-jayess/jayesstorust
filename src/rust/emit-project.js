import { emitEntry, emitModuleFunctions } from "./emit-entry.js";
import { emitNativeExports } from "./emit-native-exports.js";
import { readRuntime } from "./read-runtime.js";
import { entrySupport } from "./entry-support.js";
import { usesTypedThrowRuntime } from "./typed-throw-runtime.js";
import { usesLocalTaskRuntime } from "./local-task-runtime.js";
import { usesAsyncIteratorRuntime } from "./async-iterator-runtime.js";
import { nativeBuild } from "./native-build.js";
import { executableAttributes } from "./executable-attributes.js";

export function emitProject(graph, main, reachable, { sharedLibrary, catchExportErrors, icon, consoleEnabled }) {
  const dependencies = new Set([...reachable].flatMap((fn) => fn.dependencies ?? (fn.dependency ? [fn.dependency] : [])));
  const additional = [...reachable].flatMap((fn) => fn.runtimeSupport ?? []);
  const runtime = readRuntime(dependencies, additional);
  const modules = [...runtime.keys()];
  const cef = runtime.has("jayess_cef");
  if (cef && !main) throw new Error("jayess:cef requires an executable entry point");
  const initializers = [];
  const sources = new Map([...runtime].map(([name, code]) => [`${name}.rs`, code]));
  for (const module of graph.ordered) {
    if (module === graph.entry) continue;
    const functions = module.functions.flatMap((fn) => fn.variants).filter((fn) => reachable.has(fn));
    if (!functions.length && !module.initializer) continue;
    const name = `jayess_module_${module.id}`;
    modules.push(name);
    sources.set(`${name}.rs`, emitModuleFunctions(functions, module.initializer).join("\n\n") + "\n");
    if (module.initializer) initializers.push(`${name}::jayess_init_module`);
  }
  const entryFile = main ? "main.rs" : "lib.rs";
  if (graph.entry.initializer) initializers.push("jayess_init_module");
  const moduleIterators = [...sources.values()].some((source) => source.includes("crate::JayessIterator"));
  const moduleAsyncIterators = [...sources.values()].some(usesAsyncIteratorRuntime);
  const moduleTasks = [...sources.values()].some((source) => source.includes("crate::JayessTask"));
  const moduleLocalTasks = graph.ordered.some(({ initializer }) => initializer?.awaits) ||
    [...sources.values()].some(usesLocalTaskRuntime);
  const moduleLocalThrows = [...sources.values()].some((source) => source.includes("crate::JayessLocalThrow"));
  const moduleTypedThrows = [...sources.values()].some(usesTypedThrowRuntime);
  const support = entrySupport(graph.ordered, reachable, runtime);
  let entrySource = executableAttributes(Boolean(main), consoleEnabled) + emitEntry(graph.entry, main, {
    modules, initializers, support, moduleIterators, moduleAsyncIterators, moduleTasks, moduleLocalTasks, moduleLocalThrows, moduleTypedThrows,
  });
  let header;
  if (sharedLibrary) {
    const native = emitNativeExports(graph.entry, initializers.length > 0, catchExportErrors);
    entrySource += "\n" + native.rust;
    header = native.header;
  }
  sources.set(entryFile, entrySource);
  return { entryFile, sources, dependencies, sharedLibrary, cef, header, ...nativeBuild(dependencies, icon, cef, consoleEnabled) };
}
