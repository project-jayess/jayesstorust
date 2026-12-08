import { parseCatchBinding } from "./catch-binding.js";
import { generatorStage } from "./generator-stage.js";

export function parseGeneratorTry(cursor, offset, statements, block) {
  const closure = (body, parameters = []) => generatorStage(body, offset, { parameters });
  const returning = (value) => ({ kind: "return", value, offset });
  let protectedBody = closure(block());
  let value;
  if (cursor.consume("catch")) {
    const target = parseCatchBinding(cursor);
    const input = { kind: "identifier", name: "#caught", offset: target?.offset ?? offset };
    const body = block(target ? [{ pattern: target }] : []);
    if (target) body.unshift({
      kind: "declaration", mutable: false, target, value: { ...input }, offset: target.offset,
    });
    const handler = closure(body, [{ pattern: input, rest: false, fallback: null }]);
    value = { kind: "generatorTry", offset, protectedBody, handler };
  }
  if (cursor.consume("finally")) {
    if (value) protectedBody = closure([returning(value)]);
    value = { kind: "generatorFinally", offset, protectedBody, cleanup: closure(block()) };
  }
  if (!value) cursor.fail("A generator try requires a catch or finally block");
  return { ...closure([...statements, returning(value)]), delegate: true };
}
