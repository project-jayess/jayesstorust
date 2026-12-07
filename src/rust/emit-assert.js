import { exceptionPayloadType, taggedException } from "./exception-payload.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitEquality } from "./emit-nullable.js";
import { truthTest } from "./emit-truth-test.js";
import { convertValue } from "./emit-union.js";
import { nullable } from "../semantic/value-types.js";

const defaults = new Map([
  ["assert.ok", "Expected a truthy value"],
  ["assert.equal", "Expected equal values"],
  ["assert.notEqual", "Expected different values"],
  ["assert.fail", "Assertion failed"],
  ["assert.throws", "Expected a Jayess exception"],
]);

export function emitAssert(operation, args, types) {
  const binary = operation === "assert.equal" || operation === "assert.notEqual";
  const arity = binary ? 2 : Number(operation !== "assert.fail");
  const message = args[arity] === undefined ? "None::<std::rc::Rc<str>>"
    : convertValue(args[arity], types[arity], nullable("string"));
  const failure = emitThrow(`message.as_deref().unwrap_or("${defaults.get(operation)}")`);
  const bindings = args.slice(0, arity).map((code, index) => `let value_${index} = ${code};`).join(" ");
  let body = failure;
  if (operation === "assert.throws") {
    body = `match std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| value_0())) {
      Ok(_) => { ${failure} },
      Err(payload) => match payload.downcast::<${exceptionPayloadType}>() {
        Ok(message) if ${taggedException("message")} => std::rc::Rc::<str>::from(message.1),
        Ok(payload) => std::panic::resume_unwind(payload),
        Err(payload) => std::panic::resume_unwind(payload),
      },
    }`;
  } else if (operation === "assert.ok") {
    body = `if !(${truthTest(types[0], "value_0")}) { ${failure} }`;
  } else if (binary) {
    const equal = emitEquality("value_0", "value_1", ...types);
    body = `if ${operation === "assert.equal" ? "!" : ""}(${equal}) { ${failure} }`;
  }
  return `{ ${bindings} let message: Option<std::rc::Rc<str>> = ${message}; ${body} }`;
}
