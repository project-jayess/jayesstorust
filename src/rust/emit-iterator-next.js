import { emitAggregate } from "./emit-object.js";
import { convertValue } from "./emit-union.js";
import { completionShape } from "./emit-generator-transfer.js";
import { rustType } from "./value-types.js";
import { valueAlternatives } from "../semantic/value-types.js";

const scalarCompletions = new Map([
  ["number", ["Number(value)", "*value"]],
  ["boolean", ["Boolean(value)", "*value"]],
  ["string", ["Text(value)", "std::rc::Rc::<str>::from(value.as_str())"]],
  ["bytes", ["Bytes(value)", "value.clone()"]],
]);

export function emitIteratorNext(code, element, result) {
  const value = result.fields[1][1];
  const present = convertValue("item", element, value);
  const absent = convertValue("()", "null", value);
  return `{
    let iterator = ${code};
    let item = iterator.borrow_mut().next();
    match item {
      Some(item) => ${emitAggregate(["false", present])},
      None => ${emitAggregate(["true", absent])},
    }
  }`;
}

export function emitIteratorCompletion([code, shape], result) {
  const type = result.fields[1][1];
  const absent = convertValue("()", "null", type);
  const arms = valueAlternatives(type).filter((member) => member !== "null").map((member) => {
    const scalar = scalarCompletions.get(member);
    if (scalar) {
      const [variant, value] = scalar;
      return `crate::JayessCompletion::${variant} => ${convertValue(value, member, type)},`;
    }
    return `crate::JayessCompletion::Shaped(tag, value) if *tag == ${completionShape(member)} =>
      value.downcast_ref::<${rustType(member)}>()
        .map(|item| ${convertValue("item.clone()", member, type)}).unwrap_or(${absent}),`;
  });
  return `{
    let iterator = ${code};
    ${shape === undefined ? "" : `let _ = ${shape};`}
    let iterator = iterator.borrow();
    let value = match &*iterator.completion.borrow() { ${arms.join(" ")} _ => ${absent} };
    ${emitAggregate(["iterator.done", "value"])}
  }`;
}
