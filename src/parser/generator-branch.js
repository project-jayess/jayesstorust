import { parseGeneratorValue } from "./generator-value.js";
import { splitGeneratorControlValue } from "./generator-value-steps.js";

export function parseGeneratorBranch(cursor, offset, prefix, parseChild) {
  cursor.expect("(");
  const condition = parseGeneratorValue(cursor);
  cursor.expect(")");
  const consequent = parseChild();
  let alternate = generatorReturn([], offset);
  if (cursor.consume("else")) {
    const token = cursor.current;
    alternate = cursor.consume("if")
      ? generatorReturn(parseGeneratorBranch(cursor, token.offset, [], parseChild), token.offset)
      : parseChild();
  }
  return splitGeneratorControlValue(condition, prefix, (resumed, statements) => ({
    kind: "closure", parameters: [], offset, delegate: true,
    body: [...statements, { kind: "if", condition: resumed, consequent, alternate, offset }],
  }));
}

function generatorReturn(steps, offset) {
  return [{ kind: "return", value: { kind: "generator", steps, offset }, offset }];
}
