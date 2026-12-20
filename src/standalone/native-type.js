import { join } from "jayess:array";
import { parseInt } from "jayess:number";
import { endsWith, includes, indexOf, slice, split, startsWith, trim } from "jayess:string";
import { edgeError } from "./module-graph.js";
import { nativePointer } from "./native-pointer.js";
import { unsizedText } from "./native-unsized.js";
import { byteCollection, byteReference } from "./native-byte-types.js";
import { nativeIterator } from "./native-iterator-type.js";
import { isRustWindow } from "../modules/rust-window-type.js";

function scalarKind(type) {
  if (type === "bool") { return "boolean"; }
  if (type === "char" || type === "String" || type === "&str" || type === "&'static str") { return "string"; }
  if (type === "()") { return "null"; }
  for (const number of ["f32", "f64", "i8", "i16", "i32", "i64", "i128", "isize", "u8", "u16", "u32", "u64", "u128", "usize"]) {
    if (type === number) { return "number"; }
  }
  return "";
}

function scalar(type) { return { form: "scalar", type, item: "", width: -1 }; }

function genericForm(path) {
  const name = startsWith(path, "::") ? slice(path, 2) : path;
  for (const generic of [
    { form: "option", names: "Option std::option::Option core::option::Option" },
    { form: "vector", names: "Vec std::vec::Vec alloc::vec::Vec" },
    { form: "box", names: "Box std::boxed::Box alloc::boxed::Box" },
    { form: "rc", names: "Rc std::rc::Rc alloc::rc::Rc" },
    { form: "arc", names: "Arc std::sync::Arc alloc::sync::Arc" },
    { form: "pin", names: "Pin std::pin::Pin core::pin::Pin" },
  ]) {
    for (const alias of split(generic.names, " ")) {
      if (name === alias) { return generic.form; }
    }
  }
  return "";
}

export function nativeType(type) {
  const text = trim(type);
  if (startsWith(text, "&")) {
    const borrowed = trim(slice(text, startsWith(text, "&'static ") ? 9 : 1));
    const exclusive = startsWith(borrowed, "mut ");
    const item = exclusive ? trim(slice(borrowed, 4)) : borrowed;
    const pointee = nativeType(item);
    if (byteCollection(pointee)) { return { form: exclusive ? "byteMut" : "byteView", type: text, item, width: -1 }; }
    if (!exclusive && (pointee.form === "array" || pointee.form === "vector" || pointee.form === "slice")) {
      return { form: "view", type: text, item, width: -1 };
    }
    return scalar(text);
  }
  var end = -1;
  var separator = -1;
  var brackets = 0;
  var angles = 0;
  for (const char of text) {
    end = end + 1;
    if (char === "[") { brackets = brackets + 1; }
    if (char === "]") { brackets = brackets - 1; }
    if (char === "<") { angles = angles + 1; }
    if (char === ">") { angles = angles - 1; }
    if (char === ";" && brackets === 1 && angles === 0) { separator = end; }
  }
  const open = indexOf(text, "<");
  if (open > 0 && endsWith(text, ">")) {
    const form = genericForm(trim(slice(text, 0, open)));
    if (form !== "") {
      return { form, type: text, item: trim(slice(text, open + 1, end)), width: -1 };
    }
  }
  if (startsWith(text, "[") && endsWith(text, "]")) {
    if (separator < 0) { return { form: "slice", type: text, item: trim(slice(text, 1, end)), width: -1 }; }
    const count = trim(slice(text, separator + 1, end));
    if (count === "") { return scalar(text); }
    for (const digit of count) { if (!includes("0123456789", digit)) { return scalar(text); } }
    return { form: "array", type: text, item: trim(slice(text, 1, separator)), width: parseInt(count) ?? -1 };
  }
  return scalar(text);
}

export function collectionStorage(target) {
  if (target.form !== "slice") { return target; }
  return nativeType(join(["Vec<", target.item, ">"], ""));
}

export function viewStorage(shape) {
  return collectionStorage(nativeType(shape.item));
}

function hidesNull(shape) {
  if (shape.form === "pin" || nativePointer(shape.form) !== "") {
    return hidesNull(nativeType(shape.item));
  }
  return shape.form === "option" || shape.type === "()";
}

function validate(shape, result, collection, source, edge, slots) {
  const form = shape.form;
  if (form === "scalar") {
    const kind = scalarKind(shape.type);
    const borrowed = shape.type === "&str" || shape.type === "&'static str";
    if (kind !== "" && (kind !== "null" || (result && !collection)) &&
        (!borrowed || result || (!collection && shape.type === "&str"))) {
      return kind;
    }
  } else {
    const item = nativeType(shape.item);
    if (form === "option") {
      if (!hidesNull(item)) {
        const kind = validate(item, result, collection, source, edge, slots);
        return result ? "" : join([kind, "?"], "");
      }
    } else if (form === "pin") {
      if (nativePointer(item.form) !== "" || item.form === "view" || byteReference(item)) {
        return validate(item, result, collection, source, edge, slots);
      }
    } else if (nativePointer(form) !== "") {
      if (unsizedText(item.type) !== "") { return "string"; }
      if (item.type !== "()") {
        return validate(collectionStorage(item), result, collection, source, edge, slots);
      }
    } else if (form === "view" || byteReference(shape)) {
      if (result || !startsWith(shape.type, "&'static ")) {
        return validate(viewStorage(shape), result, collection, source, edge, slots);
      }
    } else if (form === "array" || form === "vector") {
      if (byteCollection(shape)) {
        if (form === "array" && (shape.width < 0 || shape.width > 9007199254740991)) {
          edgeError(source, edge.offset, "Rust fixed byte array width must be a nonnegative safe integer");
        }
        return "bytes";
      }
      const width = shape.width === 0 ? 1 : shape.width;
      const occupied = form === "vector" ? slots : slots * width;
      if (form === "array" && (shape.width < 0 || shape.width > 32 || occupied > 256)) {
        edgeError(source, edge.offset, "Rust fixed array dimensions must be 0 to 32 with at most 256 expanded slots");
      }
      validate(item, result, true, source, edge, occupied);
      return form === "array" ? "array" : result ? "sequence" : "array|sequence";
    }
  }
  edgeError(source, edge.offset, join(["Unsupported Rust ", result ? "result" : "parameter",
    " type '", shape.type, "' in signature for '", edge.imported, "'"], ""));
  return "";
}

export function nativeKind(type, result, source, edge) {
  if (!result && isRustWindow(type)) { return "nativeWindow"; }
  if (result) {
    const iterator = nativeIterator(type);
    if (iterator.item !== "") { return iterator.optional ? "" : "iterator"; }
  }
  return validate(nativeType(type), result, false, source, edge, 1);
}
