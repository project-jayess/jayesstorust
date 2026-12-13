import { join } from "jayess:array";
import { startsWith } from "jayess:string";
import { nativeType } from "./native-type.js";
import { nativePointer } from "./native-pointer.js";
import { unsizedText } from "./native-unsized.js";
import { byteCollection, byteReference } from "./native-byte-types.js";

// Every result path reads from a shared reference into a Rust value.
export function nativeResult(shape, value) {
  const type = shape.type;
  if (shape.form === "option") {
    return join([value, ".as_ref().map_or(V::Null, |item| ", nativeResult(nativeType(shape.item), "item"), ")"], "");
  }
  if (shape.form === "view" || byteReference(shape)) { return nativeResult(nativeType(shape.item), value); }
  if (byteCollection(shape)) { return join(["runtime::copied_bytes(&(", value, ")[..])"], ""); }
  if (shape.form === "vector" || shape.form === "array" || shape.form === "slice") {
    const output = shape.form === "array" ? "V::array" : "V::sequence";
    return join([output, "(", value, ".iter().map(|item| ", nativeResult(nativeType(shape.item), "item"), ").collect())"], "");
  }
  if (shape.form === "pin") {
    const pinned = nativeType(shape.item);
    return join(["{ let item = ", value, ".as_ref().get_ref(); ", nativeResult(nativeType(pinned.item), "item"), " }"], "");
  }
  if (nativePointer(shape.form) !== "") {
    return join(["{ let item = ", value, ".as_ref(); ", nativeResult(nativeType(shape.item), "item"), " }"], "");
  }
  if (type === "f64" || type === "f32") { return join(["V::Number(*", value, " as f64)"], ""); }
  if (type === "bool") { return join(["V::Bool(*", value, ")"], ""); }
  if (type === "char") { return join(["V::text(", value, ".to_string())"], ""); }
  const unsized = unsizedText(type);
  if (type === "String" || type === "&str" || type === "&'static str" || unsized === "str") {
    return join(["V::text(", value, ")"], "");
  }
  if (unsized !== "") { return join(["V::text(", value, ".to_string_lossy())"], ""); }
  if (type === "()") { return "V::Null"; }
  return startsWith(type, "u") ? join(["runtime::native_unsigned(*", value, " as u128)"], "")
    : join(["runtime::native_signed(*", value, " as i128)"], "");
}
