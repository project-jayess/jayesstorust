import { iterationPlan } from "./check-iteration.js";
import { cursorCompletionShapes } from "./generator-completion-analysis.js";
import { joinTypes, nullable, valueAlternatives } from "./value-types.js";

export function checkAsyncYield(expression, check, { recordAsyncYield, suspendCursorSlots, throwEffect, fail }) {
  if (!recordAsyncYield) fail(expression, "Yield requires an async generator body");
  const value = check(expression.value);
  suspendCursorSlots();
  let result = "null";
  if (expression.delegate) {
    expression.delegates = valueAlternatives(value).map((source) => {
      const asynchronous = source?.kind === "asyncIterator";
      const plan = iterationPlan(asynchronous ? "awaitOf" : "of", source);
      if (!plan) fail(expression.value, "Async yield delegation requires an iterable or async iterator");
      const shapes = source.kind === "iterator" ? cursorCompletionShapes(expression.value) : undefined;
      if (asynchronous) throwEffect(source.rejection, expression);
      const result = asynchronous ? nullable(source.result) : joinTypes(["null", ...(shapes ?? [])]);
      return { ...plan, source, result, shapes };
    });
    expression.yieldElement = joinTypes(expression.delegates.map(({ element }) => element));
    result = joinTypes(expression.delegates.map(({ result }) => result));
  } else expression.yieldElement = value;
  recordAsyncYield(expression);
  return expression.readsInput ? "generatorResumePayload" : result;
}

export function finishAsyncYields(yields) {
  const type = joinTypes(yields.map((node) => node.yieldElement));
  for (const expression of yields) expression.yieldType = type;
  return type;
}
