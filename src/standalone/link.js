import { mutable, push, pop, join } from "jayess:array";
import { startsWith } from "jayess:string";
import { builtin } from "./builtins.js";
import { rustFunction } from "./rust-text.js";

export function moduleIndex(modules, filename) {
  var i = 0;
  for (const module of modules) {
    if (module.filename === filename) { return i; }
    i = i + 1;
  }
  return -1;
}

export function functionIndex(module, identifier, exported) {
  var i = 0;
  for (const candidate of module.functions) {
    if (candidate.identifier === identifier && (!exported || candidate.exported)) { return i; }
    i = i + 1;
  }
  return -1;
}

function add(symbols, name, callable, filename) {
  for (const existing of symbols) {
    if (existing.name === name) {
      throw join([filename, ": duplicate module binding '", name, "'"], "");
    }
  }
  push(symbols, { name, target: callable.target, minimum: callable.minimum, maximum: callable.maximum });
}

function userFunction(moduleId, index) {
  return { target: rustFunction(moduleId, index), minimum: 0, maximum: -1 };
}

function importedTarget(modules, binding, filename) {
  if (startsWith(binding.specifier, "jayess:")) {
    const target = builtin(binding.specifier, binding.imported);
    if (target.target !== "") { return target; }
    throw join([filename, ": unsupported standalone import ", binding.specifier, ".", binding.imported], "");
  }
  var i = 0;
  for (const module of modules) {
    if (module.filename === binding.path) {
      const index = functionIndex(module, binding.imported, true);
      if (index >= 0) { return userFunction(i, index); }
      throw join([filename, ": missing export '", binding.imported, "' in ", binding.specifier], "");
    }
    i = i + 1;
  }
  throw join([filename, ": use transpileFile() to load '", binding.specifier, "'"], "");
}

export function link(modules, module, moduleId) {
  const symbols = mutable([{ name: "", target: "", minimum: 0, maximum: -1 }]);
  pop(symbols);
  var index = 0;
  for (const declaration of module.functions) {
    add(symbols, declaration.identifier, userFunction(moduleId, index), module.filename);
    index = index + 1;
  }
  for (const binding of module.imports) {
    add(symbols, binding.local, importedTarget(modules, binding, module.filename), module.filename);
  }
  return symbols;
}
