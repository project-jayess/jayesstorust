import { jayessRustReturnType, jayessRustType } from "./rust-abi-types.js";
import { splitRustTypeList } from "./rust-tuple-types.js";
import { rustRootDeclarations } from "./rust-root-declarations.js";
import { resolveRustFunctionExports, rustFunctionReexports } from "./rust-function-reexports.js";
import { rustModuleSources } from "./rust-module-sources.js";
import { rustSignatureTypeScopes } from "./rust-signature-type-scopes.js";
import { normalizeRustPreludePaths } from "./rust-prelude-paths.js";
import { rustFunctionSignature } from "./rust-function-signature.js";
import { rustFunctionParameters } from "./rust-function-parameters.js";
import { concreteRustSignature } from "./rust-const-function.js";

function abiType(source, prepare, expandType) {
  const prepared = prepare(source);
  const expanded = prepared === undefined ? undefined : expandType(prepared);
  if (expanded === undefined) return undefined;
  const type = normalizeRustPreludePaths(expanded).trim()
    .replace(/&\s*'_(?!\w)\s*/gu, "&")
    .replace(/\s+/gu, " ").replace(/&\s+/gu, "&")
    .replace(/\(\s*/gu, "(").replace(/\s*\)/gu, ")").replace(/\s*([<>,])\s*/gu, "$1").replace(/,>/gu, ">")
    .replace(/\[\s*/gu, "[").replace(/\s*\]/gu, "]").replace(/&'static\s*([\[(])/gu, "&'static $1")
    .replace(/&mut\s*\[/gu, "&mut [");
  return type;
}

// Crate-root public functions and supported re-exports. Cargo checks the actual Rust API at build time.
export function rustExports(source, { loadModule } = {}) {
  const loadSource = rustModuleSources(source, loadModule);
  const loadTypes = rustSignatureTypeScopes(loadSource);
  const moduleSignatures = new Map();
  function loadScope(path) {
    const key = path.join("::");
    if (!moduleSignatures.has(key)) {
      const text = loadSource(path);
      moduleSignatures.set(key, text === undefined ? undefined : {
        definitions: directExports(text, loadTypes(path).expand, path.length > 0),
        reexports: rustFunctionReexports(text),
      });
    }
    return moduleSignatures.get(key);
  }
  return resolveRustFunctionExports(loadScope([]), loadScope);
}

function directExports(text, expandType, unconditionalOnly = false) {
  const definitions = new Map();
  for (const declaration of rustRootDeclarations(text, "pub")) {
    if (unconditionalOnly && !declaration.unconditional) continue;
    const signature = rustFunctionSignature(declaration.text);
    if (!signature) continue;
    const { name, generics, argumentsText, resultText, whereClause } = signature;
    definitions.set(name, undefined);
    const generic = rustFunctionParameters(generics, whereClause);
    if (!generic) continue;
    const parameters = splitRustTypeList(argumentsText)?.map((parameter) => {
      const declaration = /^\s*(?:mut\s+)?(?:r#)?[A-Za-z_][A-Za-z_0-9]*\s*:\s*([^]+?)\s*$/u.exec(parameter);
      return declaration && abiType(declaration[1], generic.prepare, expandType);
    });
    const result = abiType(resultText ?? "()", generic.prepare, expandType);
    if (result && parameters?.every(Boolean)) {
      const shape = { parameters, result };
      const { constants } = generic;
      if (constants.length) {
        if (concreteRustSignature(shape, constants.map(() => 1))) definitions.set(name, { ...shape, constants });
      } else if (parameters.every(jayessRustType) && jayessRustReturnType(result)) definitions.set(name, shape);
    }
  }
  return definitions;
}
