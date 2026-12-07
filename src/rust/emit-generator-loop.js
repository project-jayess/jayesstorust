import { emitIteratorHandle } from "./emit-iterator-handle.js";
import { truthTest } from "./emit-truth-test.js";
import { rustType } from "./value-types.js";
import { emitGeneratorPull } from "./emit-generator-transfer.js";
import { emitGeneratorYieldTest, emitResumedGeneratorTest } from "./emit-generator-yield-test.js";
import { emitGeneratorLoopUpdate } from "./emit-generator-loop-update.js";
import { convertValue } from "./emit-union.js";

export function emitGeneratorLoop(expression, emitExpression) {
  if (expression.yieldCondition && !expression.resumedTest) return emitGeneratorYieldTest(expression, emitExpression);
  const condition = truthTest(expression.condition.type.result, "condition()");
  const test = expression.posttest ? `completed && !(${condition})` : `!(${condition})`;
  const conditionSteps = expression.resumedTest ? emitResumedGeneratorTest(expression)
    : { setup: "", advance: `if ${test} { return None; }` };
  const finish = expression.posttest || expression.update
    ? "let completed = current.take().is_some();" : "let _ = current.take();";
  const update = emitGeneratorLoopUpdate(expression, emitExpression);
  const bodyType = expression.iteration.type.result;
  const item = convertValue("item", bodyType.element, expression.type.element);
  return `{
    let condition = ${emitExpression(expression.condition, false)};
    let iteration = ${emitExpression(expression.iteration, false)};
    ${conditionSteps.setup}
    ${update.setup}
    let mut current = None::<${rustType(bodyType)}>;
    ${emitIteratorHandle(`std::iter::from_fn(move || loop {
      if let Some(active) = &current {
        ${emitGeneratorPull(expression.offset, item)}
      }
      ${finish}
      ${update.advance}
      ${conditionSteps.advance}
      current = Some(iteration());
    })`)}
  }`;
}
