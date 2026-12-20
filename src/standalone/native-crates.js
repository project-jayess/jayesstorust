import { join, length, push } from "jayess:array";
import { slice, startsWith } from "jayess:string";
import { edgeError } from "./module-graph.js";
import { nativeModule, nativeModuleEntry, nativePlan } from "./native-import-plan.js";
import { callTypes, findMember, moduleMember } from "./module-members.js";
import { nativeDeclaration, numericArity, readCrate } from "./native-crate-config.js";
import { crateCatalogs, findCrateDeclaration } from "./crate-catalogs.js";
import { emitNativeCall } from "./emit-native-call.js";
import { emitNativeSignature } from "./emit-native-signature.js";
import { readNativeSignature } from "./native-signature.js";
import { cargoCatalog } from "./cargo-catalog.js";
import { selectCrateLocation } from "./crate-location.js";
import { cargoDependency } from "./cargo-dependencies.js";
import { cursor } from "./cursor.js";
import { requireRuntimeCrate } from "./runtime-crates.js";
import { windowCrates } from "./window-members.js";

function dependency(plan, crate, source, edge) {
  const alias = cargoDependency(plan, crate);
  if (alias === "") {
    edgeError(source, edge.offset, join(["Conflicting Cargo sources for Rust crate '", crate.packageName, "'"], ""));
  }
  return alias;
}

function loadModule(plan, catalogs, cargo, source, edge) {
  const name = slice(edge.specifier, 5);
  const declaration = findCrateDeclaration(catalogs, source.packageRoot, name);
  const location = selectCrateLocation(cargo, source.packageRoot, name, declaration);
  edge.nativeScope = join([declaration.filename, "\0", location.filename], "");
  const loaded = nativeModule(plan, edge.specifier, edge.nativeScope);
  if (loaded !== null) { return loaded; }
  const crate = readCrate(name, declaration.definition, location, cargo.buildDirectory, source, edge);
  const module = nativeModuleEntry(edge.specifier, edge.nativeScope, dependency(plan, crate.location, source, edge),
    crate.functions, crate.typed);
  push(plan.modules, module);
  return module;
}

function addWrapper(plan, module, source, edge) {
  const declared = nativeDeclaration(module.functions, source, edge);
  const target = join(["jayess_native_call_", length(plan.wrappers)], "");
  if (module.typed) {
    const signature = readNativeSignature(declared, source, edge);
    for (const kind of signature.kinds) {
      if (kind === "nativeWindow") {
        requireRuntimeCrate(plan, { name: edge.imported, runtimeCrates: windowCrates() }, cursor(source.tokens, source.filename, edge.offset));
        break;
      }
    }
    const arity = length(signature.types);
    push(module.exports, moduleMember(edge.imported, "function", target, arity, arity, false,
      callTypes(signature.kinds, signature.resultKind, "", "Rust argument")));
    push(plan.wrappers, emitNativeSignature(target, module.alias, edge.imported, signature));
    plan.typed = true;
  } else {
    const arity = numericArity(declared, source, edge);
    push(module.exports, moduleMember(edge.imported, "function", target, arity, arity, false,
      callTypes(null, "number", "number", "Rust argument")));
    push(plan.wrappers, emitNativeCall(target, module.alias, edge.imported, arity));
  }
}

export function nativeImports(modules, entry, settings, buildDirectory) {
  const plan = nativePlan(true);
  const catalogs = crateCatalogs(entry, settings);
  const cargo = cargoCatalog(entry, settings.cargoManifest, buildDirectory);
  for (const source of modules) {
    for (const edge of source.edges) {
      if (startsWith(edge.specifier, "rust:")) {
        if (edge.kind !== "import" || edge.imported === "*" || edge.imported === "default") {
          edgeError(source, edge.offset, "Rust crate imports require an explicit named import list");
        }
        const module = loadModule(plan, catalogs, cargo, source, edge);
        if (findMember(module.exports, edge.imported).kind === "") {
          addWrapper(plan, module, source, edge);
        }
      }
    }
  }
  return plan;
}
