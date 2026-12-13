import { join, length, mutable, pop, push } from "jayess:array";
import { slice, startsWith } from "jayess:string";
import { nativeHeaderEnd, nativeHeaderOpen, nativeHeaderStart } from "../rust/native-header-text.js";

export function abiField(name, type) { return { name, type }; }

export function abiTags() {
  const tags = mutable([{ suffix: "", index: 0 }]);
  pop(tags);
  return tags;
}

export function abiLayouts() {
  const fields = mutable([abiField("", "")]);
  const layouts = mutable([{ name: "", fields, tags: abiTags() }]);
  pop(layouts);
  return layouts;
}

export function hasLayout(layouts, name) {
  for (const layout of layouts) { if (layout.name === name) { return true; } }
  return false;
}

export function declareLayout(layouts, name, fields, tags = abiTags()) {
  if (!hasLayout(layouts, name)) { push(layouts, { name, fields, tags }); }
  return name;
}

export function abiTagName(layout, tag) {
  return join([layout, "_Tag_", tag.suffix], "");
}

export function bufferLayout(layouts, input) {
  return declareLayout(layouts, input ? "JayessBufferView" : "JayessOwnedBuffer",
    mutable([abiField("data", input ? "*const u8" : "*mut u8"), abiField("length", "usize")]));
}

export function isFixedInteger(type) {
  for (const integer of ["i8", "i16", "i32", "i64", "u8", "u16", "u32", "u64"]) {
    if (type === integer) { return true; }
  }
  return false;
}

function cType(type) {
  if (type === "()") { return "void"; }
  if (type === "f64") { return "double"; }
  if (type === "usize") { return "size_t"; }
  if (startsWith(type, "*const ")) { return join(["const ", cType(slice(type, 7)), " *"], ""); }
  if (startsWith(type, "*mut ")) { return join([cType(slice(type, 5)), " *"], ""); }
  if (isFixedInteger(type)) {
    return join([startsWith(type, "u") ? "uint" : "int", slice(type, 1), "_t"], "");
  }
  return join(["struct ", type], "");
}

export function rustLayouts(layouts) {
  const parts = mutable([""]);
  for (const layout of layouts) {
    push(parts, join(["#[repr(C)]\n#[derive(Default)]\npub struct ", layout.name, " {\n"], ""));
    for (const field of layout.fields) {
      push(parts, join(["    pub ", field.name, ": ", field.type, ",\n"], ""));
    }
    push(parts, "}\n\n");
  }
  return join(parts, "");
}

export function cPrototype(name, parameters, result) {
  const args = mutable([""]);
  pop(args);
  var index = 0;
  for (const parameter of parameters) {
    push(args, join([cType(parameter), " arg_", index], ""));
    index = index + 1;
  }
  return join([cType(result), " ", name, "(", length(args) === 0 ? "void" : join(args, ", "), ");\n"], "");
}

function usesSize(layouts) {
  for (const layout of layouts) {
    for (const field of layout.fields) {
      if (field.type === "usize") { return true; }
    }
  }
  return false;
}

export function cHeader(layouts, prototypes) {
  const parts = mutable([nativeHeaderStart, usesSize(layouts) ? "#include <stddef.h>\n" : "", nativeHeaderOpen]);
  for (const layout of layouts) {
    if (length(layout.tags) > 0) {
      push(parts, join(["enum ", layout.name, "_Tags {\n"], ""));
      for (const tag of layout.tags) {
        push(parts, join(["    ", abiTagName(layout.name, tag), " = ", tag.index, ",\n"], ""));
      }
      push(parts, "};\n");
    }
    push(parts, join(["struct ", layout.name, " {\n"], ""));
    for (const field of layout.fields) {
      push(parts, join(["    ", cType(field.type), " ", field.name, ";\n"], ""));
    }
    push(parts, "};\n\n");
  }
  push(parts, join(prototypes, ""));
  push(parts, nativeHeaderEnd);
  return join(parts, "");
}
