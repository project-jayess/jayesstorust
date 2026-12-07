import { jayessRustReturnType, jayessRustType } from "./rust-abi-types.js";
import { splitRustTypeList } from "./rust-tuple-types.js";
import { eraseRustSignatureLifetimes, rustLifetimeParameters } from "./rust-signature-lifetimes.js";
import { rustRootDeclarations } from "./rust-root-declarations.js";
import { resolveRustFunctionExports, rustFunctionReexports } from "./rust-function-reexports.js";
import { rustModuleSources } from "./rust-module-sources.js";
import { rustSignatureTypeScopes } from "./rust-signature-type-scopes.js";
import { normalizeRustPreludePaths } from "./rust-prelude-paths.js";
import { rustFunctionSignature } from "./rust-function-signature.js";

function abiType(source, lifetimes, expandType, typeOf = jayessRustType) {
  const expanded = expandType(eraseRustSignatureLifetimes(source, lifetimes));
  if (expanded === undefined) return undefined;
  const type = normalizeRustPreludePaths(expanded).trim()
    .replace(/&\s*'_(?!\w)\s*/gu, "&")
    .replace(/\s+/gu, " ").replace(/&\s+/gu, "&")
    .replace(/\(\s*/gu, "(").replace(/\s*\)/gu, ")").replace(/\s*([<>,])\s*/gu, "$1").replace(/,>/gu, ">")
    .replace(/\[\s*/gu, "[").replace(/\s*\]/gu, "]").replace(/&'static\s*([\[(])/gu, "&'static $1")
    .replace(/&mut\s*\[/gu, "&mut [");
  return typeOf(type) ? type : undefined;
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
    const lifetimes = rustLifetimeParameters(generics, whereClause);
    if (!lifetimes) continue;
    const parameters = splitRustTypeList(argumentsText)?.map((parameter) => {
      const declaration = /^\s*(?:mut\s+)?(?:r#)?[A-Za-z_][A-Za-z_0-9]*\s*:\s*([^]+?)\s*$/u.exec(parameter);
      return declaration && abiType(declaration[1], lifetimes, expandType);
    });
    const result = abiType(resultText ?? "()", lifetimes, expandType, jayessRustReturnType);
    if (result && parameters?.every(Boolean)) {
      definitions.set(name, { parameters, result });
    }
  }
  return definitions;
}
