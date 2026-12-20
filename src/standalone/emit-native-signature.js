import { join, mutable, pop, push } from "jayess:array";
import { nativeType, viewStorage } from "./native-type.js";
import { nativePointer } from "./native-pointer.js";
import { nativeOwner, unsizedInput, unsizedText } from "./native-unsized.js";
import { nativeResult } from "./emit-native-result.js";
import { usesNativeView } from "./emit-native-view.js";
import { byteCollection, byteReference } from "./native-byte-types.js";
import { stageNativeView } from "./emit-native-backing.js";
import { emitNativeIterator } from "./emit-native-iterator.js";
import { isRustWindow } from "../modules/rust-window-type.js";

function argument(shape, value, backing) {
  const type = shape.type;
  if (isRustWindow(type)) { return join(["runtime::desktop_arc_window(", value, ")"], ""); }
  if (byteReference(shape)) {
    return join(["V::clone(", value, ")"], "");
  }
  if (shape.form === "view") {
    const storage = viewStorage(shape);
    return argument(storage, value, usesNativeView(storage));
  }
  if (byteCollection(shape)) {
    return shape.form === "array"
      ? join(["runtime::fixed_bytes::<", shape.width, ">(", value, ")"], "")
      : join(["runtime::borrow_bytes(", value, ").to_vec()"], "");
  }
  if (shape.form === "option") {
    return join(["match ", value, " { V::Null => None, item => Some(",
      argument(nativeType(shape.item), "item", backing), ") }"], "");
  }
  if (shape.form === "vector" || shape.form === "array" || shape.form === "slice") {
    const conversion = shape.form === "array" ? join(["native_fixed::<_, ", shape.width, ">"], "") : "native_vec";
    return join(["runtime::", conversion, "(", value, ", |item| ", argument(nativeType(shape.item), "item", backing), ")"], "");
  }
  if (shape.form === "pin") {
    const pointer = nativeType(shape.item);
    if (backing) { return argument(pointer, value, true); }
    const item = nativeType(pointer.item);
    return nativeOwner(pointer.form, item, argument(item, value, false), true);
  }
  const pointer = nativePointer(shape.form);
  if (pointer !== "") {
    const item = nativeType(shape.item);
    const inner = argument(item, value, backing);
    return backing ? inner : nativeOwner(shape.form, item, inner);
  }
  const unsized = unsizedText(type);
  if (unsized !== "") { return unsizedInput(unsized, value); }
  if (type === "f64") { return join(["runtime::number(", value, ")"], ""); }
  if (type === "f32") { return join(["runtime::number(", value, ") as f32"], ""); }
  if (type === "bool") { return join(["runtime::native_bool(", value, ")"], ""); }
  if (type === "char") { return join(["runtime::native_char(", value, ")"], ""); }
  if (type === "&str") { return join(["runtime::text(", value, ")"], ""); }
  if (type === "String") { return join(["runtime::text(", value, ").to_owned()"], ""); }
  return join([type, "::try_from(runtime::native_integer(", value,
    ")).unwrap_or_else(|_| runtime::fault(\"Rust integer argument out of range for ", type, "\"))"], "");
}

export function emitNativeSignature(target, dependency, symbol, signature) {
  const parts = mutable([""]);
  const setup = mutable([""]);
  pop(parts);
  var position = 0;
  for (const parameter of signature.types) {
    const reference = join(["&args[", position, "]"], "");
    const shape = nativeType(parameter);
    if (usesNativeView(shape)) {
      const native = stageNativeView(shape, argument(shape, reference, true), position);
      push(setup, native.setup);
      push(parts, native.value);
    } else {
      const storage = join(["input_", position], "");
      push(setup, join(["    let ", storage, " = ", argument(shape, reference, false), ";\n"], ""));
      push(parts, storage);
    }
    position = position + 1;
  }
  const iterator = emitNativeIterator(signature.result);
  const value = iterator === "" ? join(["let result = &result;\n    ",
    nativeResult(nativeType(signature.result), "result")], "") : iterator;
  return join(["fn ", target, "(args: Vec<V>) -> V {\n", join(setup, ""), "    let result = ::", dependency, "::r#", symbol,
    "(", join(parts, ", "), ");\n    ", value, "\n}\n"], "");
}
