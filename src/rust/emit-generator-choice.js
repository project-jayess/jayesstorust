import { emitIteratorHandle } from "./emit-iterator-handle.js";
import { emitAggregate } from "./emit-object.js";
import { truthTest } from "./emit-truth-test.js";
import { convertValue } from "./emit-union.js";
import { rustType } from "./value-types.js";

export function emitGeneratorChoice(expression, emit) {
  const [[, output], [, handler]] = expression.type.fields;
  const branch = (factory, unwrap) => {
    const [[, items], [, resume]] = factory.type.result.fields;
    let iterator = `std::iter::empty::<${rustType(output.element)}>()`;
    if (items !== "null") {
      const item = convertValue("item", items.element, output.element);
      iterator = `std::iter::from_fn(move || items.borrow_mut().next()).map(|item| ${item})`;
    }
    const continuation = unwrap ? "resume().expect(\"present coalescing operand\")" : "resume()";
    const value = convertValue(continuation, unwrap ? resume.result.inner : resume.result, handler.result);
    return `{ let prepared = (${emit(factory, false)})();
      let (items, resume) = { let fields = prepared.borrow(); (fields.0.clone(), fields.1.clone()) };
      let proceed: ${rustType(handler)} = std::rc::Rc::new(move || ${value});
      ${emitAggregate([emitIteratorHandle(iterator), "proceed"])} }`;
  };
  const guard = emit(expression.test, false);
  if (expression.selected) return `{ let _ = ${guard}; ${branch(expression[expression.selected], false)} }`;
  const checksPresence = expression.unwrapYes || expression.operator === "?.[]" || expression.operator === "?.()";
  const predicate = checksPresence ? "guard.is_some()" : truthTest(expression.test.type, "guard");
  return `{ let guard = ${guard};
    if ${predicate} ${branch(expression.yes, expression.unwrapYes)} else ${branch(expression.no, false)} }`;
}
