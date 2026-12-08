import { logicalOperandType } from "./check-expression.js";
import { arrayType, functionType, isNullableType, joinTypes } from "./value-types.js";

function choiceType(itemTypes, result) {
  const element = joinTypes(itemTypes.filter((type) => type !== "null").map((type) => type.element));
  return arrayType([{ kind: "iterator", element }, functionType([], result)]);
}

export function checkGeneratorValueChain(expression, check) {
  const first = check(expression.items);
  const [[, later], [, resume]] = check(expression.prepare).result.fields;
  return choiceType([first, later], resume.result);
}

export function checkGeneratorChoice(expression, check, fail) {
  const guard = check(expression.test);
  const optional = expression.operator === "?.[]" || expression.operator === "?.()";
  const presentDefault = expression.operator === "patternDefault" && guard !== "null" && !isNullableType(guard);
  if (presentDefault || (optional && guard === "null")) {
    const selected = presentDefault ? "yes" : "no";
    expression.selected = selected;
    const [[, items], [, resume]] = check(expression[selected]).result.fields;
    return choiceType([items], resume.result);
  }
  const [[, noItems], [, noResume]] = check(expression.no).result.fields;
  const [[, yesItems], [, yesResume]] = check(expression.yes).result.fields;
  let itemTypes = [yesItems, noItems];
  let result;
  switch (expression.operator) {
    case "&&":
    case "||":
      result = logicalOperandType(guard, expression.operator === "&&" ? yesResume.result : noResume.result, expression, fail);
      break;
    case "patternDefault":
    case "??":
      if (isNullableType(guard)) {
        expression.unwrapYes = true;
        result = joinTypes([guard.inner, noResume.result]);
      } else {
        const present = guard !== "null";
        expression.selected = present ? "yes" : "no";
        itemTypes = [present ? yesItems : noItems];
        result = present ? yesResume.result : noResume.result;
      }
      break;
    case "?.[]":
    case "?.()":
      if (!isNullableType(guard)) expression.selected = "yes";
      result = expression.selected ? yesResume.result : joinTypes([yesResume.result, noResume.result]);
      break;
    default:
      result = joinTypes([yesResume.result, noResume.result]);
  }
  return choiceType(itemTypes, result);
}
