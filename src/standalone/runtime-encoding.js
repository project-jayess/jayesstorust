import { join, mutable, push } from "jayess:array";
import { encodingExpression } from "../rust/encoding-expression.js";
import { encodingFormats } from "../rust/encoding-formats.js";
import { quote } from "./rust-text.js";

function invalid(name, message) {
  return join(["fault(", quote(join(["encoding.", name, ": ", message], "")), ");"], "");
}

function codecFunction(name, input, output) {
  const borrow = input === "bytes"
    ? "let bytes = borrow_bytes(&args[0]); let input: &[u8] = &bytes;"
    : "let input = text(&args[0]);";
  const expression = encodingExpression(name, invalid(name, "invalid input"),
    invalid(name, "invalid percent escape"), invalid(name, "invalid UTF-8"));
  const wrap = output === "bytes" ? "V::bytes" : "V::text";
  return join(["pub fn encoding_", name, "(args: Vec<V>) -> V {\n", borrow, "\n", wrap, "(", expression, ")\n}\n"], "");
}

export function runtime_encoding() {
  const parts = mutable(["\n"]);
  for (const codec of encodingFormats()) {
    push(parts, codecFunction(join([codec.name, "Encode"], ""), codec.input, codec.output));
    push(parts, codecFunction(join([codec.name, "Decode"], ""), codec.output, codec.input));
  }
  return join(parts, "");
}
