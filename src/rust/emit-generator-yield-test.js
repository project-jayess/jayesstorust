import { emitIteratorHandle } from "./emit-iterator-handle.js";
import { emitGeneratorPull } from "./emit-generator-transfer.js";
import { convertValue } from "./emit-union.js";
import { truthTest } from "./emit-truth-test.js";
import { rustType } from "./value-types.js";

export function emitResumedGeneratorTest(expression) {
  const [[, yielded], [, resume]] = expression.condition.type.result.fields;
  const test = truthTest(resume.result, "resume()");
  const item = convertValue("item", expression.preparedTest ? yielded.element : yielded, expression.type.element);
  const first = expression.posttest ? `if first {
        first = false;
        current = Some(iteration());
        continue;
      }` : "";
  const pull = expression.preparedTest ? "fields.0.borrow_mut().next()" : "Some(fields.0.clone())";
  return {
    setup: `let mut resume_test = None::<${rustType(resume)}>;
    ${expression.posttest ? "let mut first = true;" : ""}`,
    advance: `${first}
      if let Some(resume) = resume_test.take() {
        if !(${test}) { return None; }
      } else {
        let (item, resume) = {
          let prepared = condition();
          let fields = prepared.borrow();
          let item = ${pull};
          (item, fields.1.clone())
        };
        if let Some(item) = item {
          resume_test = Some(resume);
          return Some(${item});
        }
        if !(${test}) { return None; }
      }`,
  };
}

export function emitGeneratorYieldTest(expression, emitExpression) {
  const condition = emitExpression(expression.condition, false);
  // A direct yield resumes with null. A pre-test loop can only yield its test.
  if (!expression.posttest) {
    return `{ let condition = ${condition}; ${emitIteratorHandle("std::iter::once_with(move || condition())")} }`;
  }

  const element = expression.type.element;
  const bodyItem = convertValue("item", expression.iteration.type.result.element, element);
  const testItem = convertValue("condition()", expression.condition.type.result, element);
  return `{
    let mut condition = Some(${condition});
    let iteration = ${emitExpression(expression.iteration, false)};
    let mut current = None;
    ${emitIteratorHandle(`std::iter::from_fn(move || {
      if condition.is_none() { return None; }
      let active = current.get_or_insert_with(|| iteration());
      ${emitGeneratorPull(expression.offset, bodyItem)}
      drop(current.take());
      condition.take().map(|condition| ${testItem})
    })`)}
  }`;
}
