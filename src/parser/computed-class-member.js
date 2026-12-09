import { patternKeyChoices } from "../ast/pattern-key-choices.js";

export function readComputedClassMember(cursor, readExpression, classKeys) {
  const { offset } = cursor.current;
  if (!cursor.consume("[")) return undefined;
  const expression = readExpression(cursor);
  cursor.expect("]");
  const keys = patternKeyChoices({ subscript: expression }, classKeys);
  const known = keys?.length && keys.every((key) => typeof key === "string");
  const member = { kind: "identifier", name: known ? keys[0] : `#runtime-key-${offset}`, offset };
  if (known && keys.length === 1) return { member, expression };
  const binding = { kind: "identifier", name: `#class-key-${offset}`, offset };
  return {
    member: { ...member, ...(known ? { computedNames: keys } : { runtimeName: true }), keyBinding: binding },
    expression, binding,
  };
}
