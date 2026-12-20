import { resolve } from "node:path";
import { jayessRustReturnType, jayessRustType } from "./rust-abi-types.js";
import { rustConstFunctionTarget } from "./rust-const-function.js";
import { isRustWindow } from "./rust-window-type.js";
import { windowDependencies } from "../stdlib/window.js";

const crateName = /^[A-Za-z_][A-Za-z0-9_-]*$/u;
const symbolName = /^[A-Za-z_][A-Za-z0-9_]*$/u;
const reservedPaths = new Set(["_", "crate", "self", "Self", "super"]);

export function loadRustCrate(name, definition, fail, edge, dependencies) {
  if (!crateName.test(name) || !definition || typeof definition !== "object") {
    fail(edge, `Rust crate '${name}' requires a Cargo.toml dependency or an explicit rustCrates definition`);
  }
  const { path, version, functions, location, signatures } = definition;
  const exports = signatures ?? functions;
  const local = typeof path === "string" && path.length > 0;
  const registry = typeof version === "string" && version.length > 0;
  if ((!location && local === registry) || !exports || typeof exports !== "object" || Array.isArray(exports)) {
    fail(edge, `Rust crate '${name}' needs one path or version and a function signature map`);
  }
  const packageName = definition.packageName ?? name;
  const requested = location ?? (local ? { path: resolve(path) } : { version });
  let dependency = dependencies.get(packageName);
  if (dependency) {
    if (dependency.location.path !== requested.path || dependency.location.version !== requested.version) {
      fail(edge, `Conflicting Cargo sources for Rust crate '${packageName}'`);
    }
    const features = new Set([...(dependency.location.features ?? []), ...(requested.features ?? [])]);
    if (features.size) dependency.location.features = [...features].sort();
    if (requested["default-features"] !== false) delete dependency.location["default-features"];
  } else {
    dependency = { name: packageName, alias: `jayess_dep_${dependencies.size}`, location: { ...requested } };
    dependencies.set(packageName, dependency);
  }
  const exportsByName = new Map();
  for (const [symbol, value] of Object.entries(exports)) {
    if (!symbolName.test(symbol) || reservedPaths.has(symbol)) fail(edge, `Invalid Rust function name '${symbol}'`);
    if (!signatures && (!Number.isSafeInteger(value) || value < 0)) {
      fail(edge, `Invalid numeric signature for Rust function '${symbol}'`);
    }
    const target = {
      rustPath: `::${dependency.alias}::r#${symbol}`,
      dependency,
      ...(signatures && value.parameters.some(isRustWindow) && { dependencies: [dependency, ...windowDependencies] }),
    };
    if (signatures && value.constants?.length) {
      exportsByName.set(symbol, rustConstFunctionTarget(value, target));
      continue;
    }
    exportsByName.set(symbol, {
      ...target,
      ...(signatures ? {
        parameterTypes: value.parameters.map(jayessRustType),
        returnType: jayessRustReturnType(value.result),
        rustSignature: value,
      } : { arity: value, returnType: "number" }),
    });
  }
  return { exportsByName };
}
