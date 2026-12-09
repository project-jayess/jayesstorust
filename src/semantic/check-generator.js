import { functionType, joinTypes } from "./value-types.js";
import { requireIterationPlan, iterationPlan } from "./check-iteration.js";

export function checkGeneratorBoundary(expression, check, fail) {
  expression.plan = iterationPlan("of", check(expression.factory).result);
  if (!expression.plan) fail(expression, "Labeled generator statements and switch arms must produce iterators");
  return { kind: "iterator", element: expression.plan.element };
}

export function checkGeneratorTry(expression, context) {
  const target = { type: "string", generator: true };
  expression.localCatch = target;
  const { protectedBody, handler } = expression;
  protectedBody.type = context.closure(protectedBody, undefined, target);
  const protectedType = protectedBody.type.result;
  handler.type = context.closure(handler, functionType([target.type], "null"));
  const handledType = expression.handler.type.result;
  return { kind: "iterator", element: joinTypes([protectedType.element, handledType.element]) };
}

export function checkGeneratorFinally(expression, check) {
  const body = check(expression.protectedBody).result;
  const cleanup = check(expression.cleanup).result;
  return { kind: "iterator", element: joinTypes([body.element, cleanup.element]) };
}

export function checkGeneratorForEach(expression, context, check) {
  const type = check(expression.iterable);
  expression.plan = requireIterationPlan(expression, type, context.fail);
  const signature = functionType([expression.plan.element], "null");
  expression.iteration.type = context.closure(expression.iteration, signature);
  return expression.iteration.type.result;
}

export function checkGeneratorLoop(expression, check) {
  const condition = check(expression.condition).result;
  const update = expression.update && check(expression.update).result;
  const body = check(expression.iteration).result;
  if (!expression.yieldCondition) {
    return expression.yieldUpdate ? { kind: "iterator", element: joinTypes([body.element, update.element]) } : body;
  }
  if (expression.resumedTest) {
    const yielded = condition.fields[0][1];
    const items = [body.element, yielded.element];
    if (expression.yieldUpdate) items.push(update.element);
    return { kind: "iterator", element: joinTypes(items) };
  }
  const element = expression.posttest ? joinTypes([body.element, condition]) : condition;
  return { kind: "iterator", element };
}

export function checkGenerator(expression, context) {
  const stages = context.generatorStages(expression);
  const elements = expression.steps.map((step) => {
    const { result } = stages.check(step);
    if (step.completion) return undefined;
    if (!step.delegate) return result;
    const plan = iterationPlan("of", result);
    if (!plan) context.fail(step, "Yield delegation requires an array, string, sequence, or iterator");
    if (step.delegateReturn) context.generatorCompletion.forward(step.body.at(-1).value);
    step.iteration = plan;
    return plan.iteration.types?.length === 0 ? undefined : plan.element;
  });
  stages.finish();
  return { kind: "iterator", element: joinTypes(elements.filter((type) => type !== undefined)) };
}
