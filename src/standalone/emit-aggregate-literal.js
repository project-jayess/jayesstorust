import { join } from "jayess:array";
import { quote } from "./rust-text.js";

export function literalSpread(code, record) {
  const operation = record ? "spread_record" : "spread_array";
  return join(["runtime::", operation, "(&mut entries, ", code, ");\n"], "");
}

export function literalElement(code) {
  return join(["entries.push(", code, ");\n"], "");
}

export function literalField(key, code) {
  return join(["entries.push((", quote(key), ".to_owned(), ", code, "));\n"], "");
}

export function aggregateLiteral(parts, record) {
  const constructor = record ? "V::record_entries" : "V::array";
  return join(["{ let mut entries = Vec::new();\n", join(parts, ""), constructor, "(entries) }"], "");
}
