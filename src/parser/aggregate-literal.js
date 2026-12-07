import { parseString } from "./string-literal.js";
import { saveComputedKey, saveLiteralEntries } from "./generator-literal-operands.js";

export function parseAggregateLiteral(cursor, offset, record, expression, generator) {
  const read = () => expression(cursor);
  const entries = cursor.list(record ? "}" : "]", (_, previous) => {
    const entry = () => readEntry(cursor, record, read, generator);
    return generator ? generator.readAfter(entry, (save) => saveLiteralEntries(previous, record, save)) : entry();
  });
  if (entries.some(({ key, spread }) => spread || key?.subscript)) {
    return { kind: record ? "recordConstruction" : "spreadArray", entries, offset };
  }
  return record ? { kind: "record", fields: entries, offset }
    : { kind: "array", elements: entries.map(({ value }) => value), offset };
}

function readEntry(cursor, record, read, generator) {
  if (cursor.consume("...")) return { spread: true, value: read() };
  if (!record) return { value: read() };
  if (cursor.current.text === "[") {
    const { offset } = cursor.advance();
    let key = { subscript: read(), offset };
    cursor.expect("]");
    cursor.expect(":");
    const value = generator ? generator.readAfter(read, (save) => { key = saveComputedKey(key, save); }) : read();
    return { key, value };
  }
  const token = cursor.current;
  const key = token.kind === "string"
    ? { name: parseString(token.text, cursor.fail), offset: cursor.advance().offset }
    : cursor.identifier();
  if (token.kind === "identifier" && (cursor.current.text === "," || cursor.current.text === "}")) {
    return { key, value: { ...key } };
  }
  cursor.expect(":");
  return { key, value: read() };
}
