import { parseSwitch } from "./control-flow.js";
import { generatorBoundary } from "./generator-boundary.js";
import { generatorCaseSelection } from "./generator-case-selection.js";
import { parseGeneratorValue } from "./generator-value.js";
import { splitGeneratorControlValue } from "./generator-value-steps.js";

export function parseGeneratorSwitch(cursor, offset, prefix, parseCase) {
  const statement = parseSwitch(cursor, undefined, offset, parseCase, parseGeneratorValue);
  if (!statement.cases.some(({ label }) => label === null)) {
    statement.cases.push({
      label: null,
      body: [{ kind: "return", value: { kind: "generator", steps: [], offset }, offset }],
    });
  }
  return splitGeneratorControlValue(statement.discriminant, prefix, (discriminant, statements) => {
    const body = statement.cases.some(({ label }) => label?.kind === "directYield")
      ? generatorCaseSelection(discriminant, statement.cases, offset)
      : [{ ...statement, discriminant }];
    return generatorBoundary(offset, statements, body);
  });
}
