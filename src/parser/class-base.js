export function readClassBase(cursor) {
  if (!cursor.consume("extends")) return undefined;
  const base = cursor.identifier();
  if (cursor.consume(".")) base.member = cursor.identifier();
  return base;
}
