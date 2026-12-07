import { iterationPlan } from "../semantic/check-iteration.js";
import { isUnionType } from "../semantic/value-types.js";
import { normalizeHttpHandler } from "./emit-http-handler.js";
import { matchUnion } from "./emit-union.js";
import { emitValueIterator } from "./emit-value-iterator.js";
import { httpHandlerType, rustType } from "./value-types.js";

export function emitHttpCompose(input, type) {
  const plan = iterationPlan("of", type);
  const normalize = (value, signature) => normalizeHttpHandler(value, signature, "http.compose");
  const convert = isUnionType(plan.element) ? matchUnion("item", plan.element, "handler", normalize)
    : plan.iteration.types?.length === 0 ? undefined : normalize("item", plan.element);
  const handlers = convert ? `let source = ${input};
    let handlers = (${emitValueIterator("source", plan.iteration, plan.element)}).map(|item| ${convert}).collect::<Vec<_>>();`
    : `let _ = ${input}; let handlers: Vec<${httpHandlerType}> = Vec::new();`;
  return `{
    ${handlers}
    std::rc::Rc::new(move |request, response: ${rustType("httpReply")}| {
      for handler in &handlers {
        if response.borrow().3 { break; }
        handler(std::rc::Rc::clone(&request), std::rc::Rc::clone(&response));
      }
    }) as ${httpHandlerType}
  }`;
}
