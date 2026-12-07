import { emitScalarSlotRead } from "./emit-scalar-slot.js";
import { truthTest } from "./emit-truth-test.js";
import { convertValue } from "./emit-union.js";

export function applyTraversalCallback(signature, available, accumulatorType) {
  const args = signature.parameters.map((type, index) => {
    const [value, actual] = available[index];
    return convertValue(value, actual, type);
  });
  const call = `callback(${args.join(", ")})`;
  return accumulatorType ? convertValue(call, signature.result, accumulatorType) : call;
}

export function emitCallbackTraversal(operation, items, { indexed = false, element, result, apply }) {
  const entry = indexed ? "(index, item)" : "item";
  const test = (value) => `{ let matched = ${apply(value)}; ${truthTest(result, "matched")} }`;
  const keep = () => `${test("item.clone()")}.then_some(item)`;
  const collect = (iterator) => `std::rc::Rc::new(${iterator}.collect::<Vec<_>>())`;
  switch (operation) {
    case "map": return collect(`${items}.map(|${entry}| ${apply("item")})`);
    case "filter": return collect(`${items}.filter_map(|${entry}| ${keep()})`);
    case "forEach": return `for ${entry} in ${items} { let _ = ${apply("item")}; }`;
    case "some": return `${items}.any(|${entry}| ${test("item")})`;
    case "every": return `${items}.all(|${entry}| ${test("item")})`;
    case "find": return emitScalarSlotRead(`let value = ${items}.find_map(|${entry}| ${keep()});`, element);
    case "findIndex": return `${items}.find_map(|${entry}| ${test("item")}.then_some(index as f64)).unwrap_or(-1.0_f64)`;
    case "reduce": return `${items}.fold(initial, |accumulator, ${entry}| ${apply("item", "accumulator")})`;
    default: throw new TypeError(`Unsupported callback traversal: ${operation}`);
  }
}
