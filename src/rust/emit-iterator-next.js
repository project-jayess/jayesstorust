import { emitAggregate } from "./emit-object.js";
import { convertValue } from "./emit-union.js";
import { decodeIteratorPayload, emitCompletionValue, encodeIteratorPayload } from "./emit-completion-value.js";
import { emitAsyncIteratorCompletion, emitAsyncIteratorNext } from "./emit-async-iterator.js";

export const iteratorIntrinsics = new Set(["iterator.next", "iterator.receive", "iterator.completion"]);

export function emitIteratorIntrinsic(operation, args, [iterator, inputType], result) {
  if (operation === "iterator.receive") return emitIteratorReceive(args, result);
  const [cursor, input] = args;
  const asynchronous = iterator.kind === "asyncIterator";
  if (operation === "iterator.completion") {
    return asynchronous ? emitAsyncIteratorCompletion(cursor, iterator) : emitIteratorCompletion(args, result);
  }
  const payload = args.length === 2 ? encodeIteratorPayload(input, inputType) : "crate::JayessCompletion::Null";
  return asynchronous ? emitAsyncIteratorNext(cursor, iterator, result, payload)
    : emitIteratorNext(cursor, iterator.element, result, payload);
}

function emitIteratorReceive([incoming, example], result) {
  return `{
    let input = ${incoming};
    let _ = ${example};
    ${decodeIteratorPayload("&input", result)}
  }`;
}

function emitIteratorNext(code, element, result, input) {
  const value = result.fields[1][1];
  const present = convertValue("item", element, value);
  const absent = convertValue("()", "null", value);
  return `{
    let iterator = ${code};
    let input = ${input};
    let item = iterator.borrow_mut().next_with_input(input);
    match item {
      Some(item) => ${emitAggregate(["false", present])},
      None => ${emitAggregate(["true", absent])},
    }
  }`;
}

function emitIteratorCompletion([code, shape], result) {
  const type = result.fields[1][1];
  return `{
    let iterator = ${code};
    ${shape === undefined ? "" : `let _ = ${shape};`}
    let iterator = iterator.borrow();
    let value = ${emitCompletionValue("iterator.completion", type)};
    ${emitAggregate(["iterator.done", "value"])}
  }`;
}
