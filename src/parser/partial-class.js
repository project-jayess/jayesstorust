import { parseClassDeclaration } from "./class-declaration.js";

export function startsPartialClass(cursor) {
  return cursor.current.text === "partial" && cursor.peek(1).text === "(" && cursor.peek(2).text === "class";
}

export function collectPartialClass(cursor, readExpression, moduleId, classKeys, start) {
  cursor.expect("partial");
  cursor.expect("(");
  const classStart = cursor.current.offset;
  cursor.expect("class");
  const fragment = { start, classStart };
  parseClassDeclaration(cursor, readExpression, moduleId, classKeys, fragment);
  cursor.expect(")");
  const end = cursor.current.offset + 1;
  cursor.expect(";");
  return { ...fragment, end };
}
