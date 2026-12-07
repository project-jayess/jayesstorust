export function parseCatchBinding(cursor) {
  if (!cursor.consume("(")) return undefined;
  const target = cursor.identifier();
  cursor.expect(")");
  return target;
}
