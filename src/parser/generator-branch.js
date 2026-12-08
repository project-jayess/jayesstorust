import { parseGeneratorValue } from "./generator-value.js";
import { splitGeneratorControlValue } from "./generator-value-steps.js";
import { generatorStage } from "./generator-stage.js";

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
  return generatorBranchSteps(condition, consequent, alternate, offset, prefix);
}

export function generatorBranchSteps(condition, consequent, alternate, offset, prefix, terminal = false) {
  return splitGeneratorControlValue(condition, prefix, (resumed, statements) => generatorStage(
    [...statements, { kind: "if", condition: resumed, consequent, alternate, offset }], offset,
    { delegate: true, terminal },
  ));
}

function generatorReturn(steps, offset) {
  return [{ kind: "return", value: { kind: "generator", steps, offset }, offset }];
}
