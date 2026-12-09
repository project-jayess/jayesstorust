const delimiters = new Set([";", ")", "]", "}", ",", ":"]);

export function readYieldOperand(cursor, read) {
  const token = cursor.advance();
  const delegate = cursor.consume("*");
  const bare = !delegate && (delimiters.has(cursor.current.text) ||
    cursor.current.kind === "templateMiddle" || cursor.current.kind === "templateTail");
  if (!bare && cursor.lineBreakBetween(token, cursor.current)) cursor.fail("Expected a value on the same line as 'yield'");
  const value = bare ? { kind: "null", offset: token.offset } : read(cursor);
  return { value, offset: token.offset, delegate };
}
