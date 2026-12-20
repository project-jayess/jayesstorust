import { functionType, nullable, recordType } from "../semantic/value-types.js";
import { webviewBuiltins, webviewDependencies } from "./webview.js";
import { webguiOptionFields } from "./webgui-options.js";
import { browserRuntime, managedWindowDependencies, managedWindowSupport } from "./browser-support.js";
import { browserRendererFields } from "./browser-renderer-type.js";

const options = {
  allowNull: true,
  projectedFields: webguiOptionFields()
    .map(({ name, type }) => ({ name, type: nullable(type), default: { kind: "null" } })),
};

const request = functionType(["string", "string"], "string", true);
const window = recordType([
  ["run", functionType(["string"], "boolean", true)],
  ["onRequest", functionType([request], "boolean", true)],
  ...browserRendererFields,
]);

function opener(backend, symbol, parameters, bundle) {
  const native = (name, parameterTypes) => ({
    rustPath: `crate::jayess_${backend.name}::${name}`,
    dependencies: backend.dependencies,
    runtimeSupport: backend.runtimeSupport,
    parameterTypes,
    returnType: window,
    ...(bundle && { assetArgument: { index: 0, kind: bundle } }),
  });
  return {
    ...native(`${symbol}_default`, parameters),
    overloads: new Map([[parameters.length + 1, native(symbol, [...parameters, options])]]),
  };
}

function choose(argumentsCount, select) {
  return {
    parameterTypes: Array(argumentsCount).fill("any"),
    specializeNative: (types) => select(types[1]),
  };
}

export function browserBuiltins(name, dependencies, support) {
  const backend = { name, dependencies: [...dependencies, ...managedWindowDependencies],
    runtimeSupport: [...support, ...managedWindowSupport] };
  const inline = opener(backend, "load_html", ["string"]);
  const files = opener(backend, "load_bundle", ["string", { projectedItems: "string" }], "webgui-files");
  const directory = opener(backend, "load_bundle", ["string"], "webgui-directory");
  const entry = opener(backend, "load_bundle", ["string", "string"], "webgui-entry");
  return new Map([
    ["open", opener(backend, "open", ["string"])],
    ["load", {
      ...inline, overloads: new Map([
        [2, choose(2, (type) => ["array", "vector", "sequence"].includes(type?.kind) ? files : inline.overloads.get(2))],
        [3, files.overloads.get(3)],
      ]),
    }],
    ["loadDir", {
      ...directory, overloads: new Map([
        [2, choose(2, (type) => type === "string" ? entry : directory.overloads.get(2))],
        [3, entry.overloads.get(3)],
      ]),
    }],
  ]);
}

export const webguiBuiltins = browserBuiltins("webgui", webviewDependencies, [browserRuntime("webgui")]);
webguiBuiltins.set("packAsset", webviewBuiltins.get("packAsset"));
