import { logicalOperandType } from "./check-expression.js";
import { arrayType, functionType, isNullableType, joinTypes } from "./value-types.js";
import { distinctCompletionShapes } from "./generator-completion-analysis.js";
import { generatorResumeShapes, rememberResumeShapes } from "./generator-resume-shapes.js";

function choiceType(itemTypes, result, continuations) {
  const element = joinTypes(itemTypes.filter((type) => type !== "null").map((type) => type.element));
  const resume = functionType([], result);
  const shapes = continuations.map(generatorResumeShapes);
  if (shapes.every(Boolean)) rememberResumeShapes(resume, distinctCompletionShapes(shapes.flat()));
  return arrayType([{ kind: "iterator", element }, resume]);
}

export function checkGeneratorValueChain(expression, check) {
  const first = check(expression.items);
  const [[, later], [, resume]] = check(expression.prepare).result.fields;
  return choiceType([first, later], resume.result, [resume]);
}

export function checkGeneratorChoice(expression, check, fail) {
  const guard = check(expression.test);
  const optional = expression.operator === "?.[]" || expression.operator === "?.()";
  const presentDefault = expression.operator === "patternDefault" && guard !== "null" && !isNullableType(guard);
  if (presentDefault || (optional && guard === "null")) {
    const selected = presentDefault ? "yes" : "no";
    expression.selected = selected;
    const [[, items], [, resume]] = check(expression[selected]).result.fields;
    return choiceType([items], resume.result, [resume]);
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
  const continuations = expression.selected === "yes" ? [yesResume]
    : expression.selected === "no" ? [noResume] : [yesResume, noResume];
  return choiceType(itemTypes, result, continuations);
}
