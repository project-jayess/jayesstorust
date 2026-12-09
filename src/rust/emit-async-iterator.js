import { emitDeferredLocalTask } from "./emit-async-task.js";
import { emitCompletionValue } from "./emit-completion-value.js";
import { emitAggregate } from "./emit-object.js";
import { convertValue, matchUnion } from "./emit-union.js";
import { emitValueIterator } from "./emit-value-iterator.js";
import { rustType } from "./value-types.js";
import { isNullableType } from "../semantic/value-types.js";

export function emitAsyncIteratorFrame(body, element, result) {
  return `crate::jayess_async_iterator::<${rustType(element)}, ${rustType(result)}, _>(
    move |_jayess_yield_slot| async move {${body})`;
}

export function emitAsyncYield(expression, emit) {
  const { value, yieldElement, yieldType, delegates } = expression;
  const publish = (code, element) => `crate::jayess_async_yield(&_jayess_yield_slot, ${convertValue(code, element, yieldType)}).await`;
  const source = emit(value, false);
  if (!delegates) return expression.readsInput ? publish(source, yieldElement)
    : `{ let _ = ${publish(source, yieldElement)}; }`;
  const branch = (code, plan) => emitDelegation(code, plan, publish("item", plan.element), expression.type);
  return delegates.length === 1 ? branch(source, delegates[0])
    : matchUnion(source, value.type, "source", (code, member) => branch(code, delegates[value.type.members.indexOf(member)]));
}

function emitDelegation(code, { iteration, element, source, result, shapes }, publish, output) {
  const asynchronous = iteration.kind === "asyncIterator";
  const save = shapes ? "let completion = delegate.borrow().completion.clone();" : "";
  const value = asynchronous ? readCompletion("crate::jayess_async_iterator_completion(&delegate).1", source.result)
    : shapes ? emitCompletionValue("completion", result, shapes) : "()";
  return `{
    let delegate = ${code};
    ${save}
    ${emitDelegationLoop(iteration, element, publish)}
    let completed = ${value};
    ${convertValue("completed", result, output)}
  }`;
}

function emitDelegationLoop(iteration, element, publish) {
  let pull;
  if (iteration.kind === "asyncIterator") pull = "crate::jayess_async_iterator_pull_with(delegate.clone(), input).await";
  else if (iteration.kind === "iterator") pull = "{ let item = delegate.borrow_mut().next_with_input(input); item }";
  else return `for item in ${emitValueIterator("delegate", iteration, element)} { let _ = ${publish}; }`;
  return `let mut input = crate::JayessCompletion::Null;
    while let Some(item) = ${pull} { input = ${publish}; }`;
}

export function emitAsyncIteratorNext(code, iterator, task, input) {
  const type = task.result.fields[1][1];
  const present = convertValue("item", iterator.element, type);
  const absent = convertValue("()", "null", type);
  return emitDeferredLocalTask([code, input], ([handle, incoming]) => `
    match crate::jayess_async_iterator_pull_with(${handle}, ${incoming}).await {
      Some(item) => ${emitAggregate(["false", present])},
      None => ${emitAggregate(["true", absent])},
    }`);
}

export function emitAsyncIteratorCompletion(code, iterator) {
  return `{
    let (done, value) = crate::jayess_async_iterator_completion(&(${code}));
    ${emitAggregate(["done", readCompletion("value", iterator.result)])}
  }`;
}

function readCompletion(code, type) {
  if (type === "null") return `{ let _ = ${code}; () }`;
  return isNullableType(type) ? `(${code}).flatten()` : code;
}
