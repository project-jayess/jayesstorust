import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";
import { encodingExpression } from "./encoding-expression.js";
import { encodingFormats } from "./encoding-formats.js";

export function emitEncoding(operation, source) {
  const name = operation.slice("encoding.".length);
  const encoding = name.endsWith("Encode");
  const format = encodingFormats().find((entry) => name === entry.name + (encoding ? "Encode" : "Decode"));
  if (!format) throw new TypeError(`Unsupported encoding intrinsic: ${operation}`);
  const input = encoding ? format.input : format.output;
  const output = encoding ? format.output : format.input;
  const body = encodingExpression(name, emitThrow(`"${operation}: invalid input"`),
    emitThrow(`"${operation}: invalid percent escape"`), emitThrow(`"${operation}: invalid UTF-8"`));
  const borrow = input === "bytes"
    ? "let bytes = value.borrow(); let input: &[u8] = &bytes;"
    : "let input: &str = &value;";
  const result = output === "bytes" ? emitBytesValue(body) : `std::rc::Rc::<str>::from(${body})`;
  return `{ let value = ${source}; ${borrow} ${result} }`;
}
