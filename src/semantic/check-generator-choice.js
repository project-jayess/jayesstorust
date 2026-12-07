import { requireType } from "./check-expression.js";
import { arrayType, functionType, isNullableType, joinTypes } from "./value-types.js";

function choiceType(itemTypes, result) {
  const element = joinTypes(itemTypes.filter((type) => type !== "null").map((type) => type.element));
  return arrayType([{ kind: "iterator", element }, functionType([], result)]);
}

export function checkGeneratorChoice(expression, check, fail) {
  const guard = check(expression.test);
  const [[, noItems], [, noResume]] = check(expression.no).result.fields;
  const optional = expression.operator === "?.[]" || expression.operator === "?.()";
  if (optional && guard === "null") {
    expression.selected = "no";
    return choiceType([noItems], noResume.result);
  }
  const [[, yesItems], [, yesResume]] = check(expression.yes).result.fields;
  let itemTypes = [yesItems, noItems];
  let result;
  switch (expression.operator) {
    case "&&":
    case "||":
      requireType(expression.operator === "&&" ? yesResume.result : noResume.result,
        guard, expression, "Logical operand types", fail);
      result = guard;
      break;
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
