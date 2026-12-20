import { collectionMember } from "../semantic/collection-member.js";
import { iterationPlan } from "../semantic/check-iteration.js";
import { emitAggregate } from "./emit-object.js";
import { orderedCollectionRuntime } from "./ordered-collection-runtime.js";
import { convertValue } from "./emit-union.js";
import { emitValueIterator } from "./emit-value-iterator.js";
import { rustType } from "./value-types.js";

const handle = (values) => `std::rc::Rc::new(std::cell::RefCell::new(${values}))`;
const empty = () => `Vec::<${rustType(collectionMember)}>::new()`;
const contains = (target, value) => `${target}.iter().any(|item| same_member(item, ${value}))`;
const add = (target, value) => `ordered_add_value(&mut ${target}, ${value}, same_member);`;

export function emitSet(operation, [input, second], types) {
  const name = operation.slice("set.".length);
  const compare = `use crate::jayess_same_member as same_member; ${orderedCollectionRuntime}`;
  if (name === "create") return handle(empty());
  if (name === "fromValues") {
    const plan = iterationPlan("of", types[0]);
    const insert = plan.iteration.types?.length === 0 ? "" : `
      for item in ${emitValueIterator("input", plan.iteration, plan.element)} {
        let value = ${convertValue("item", plan.element, collectionMember)};
        ${add("values", "value")}
      }`;
    return `{ ${compare} let input = ${input}; let mut values = ${empty()}; ${insert} ${handle("values")} }`;
  }
  const member = ["add", "has", "deleteValue"].includes(name);
  const setup = `let set = ${input};
    ${member ? `let value = ${convertValue(second, types[1], collectionMember)};` : ""}`;
  const body = {
    add: `{ let mut values = set.borrow_mut(); ${add("values", "value")} } set`,
    has: `let has = ${contains("set.borrow()", "&value")}; has`,
    deleteValue: `let mut values = set.borrow_mut();
      if let Some(index) = values.iter().position(|item| same_member(item, &value)) { values.remove(index); true } else { false }`,
    clear: "set.borrow_mut().clear(); set",
    size: "let size = set.borrow().len() as f64; size",
    values: "let values = set.borrow().clone(); std::rc::Rc::new(values)",
    entries: `let entries = set.borrow().iter().map(|item|
      ${emitAggregate(["item.clone()", "item.clone()"])}).collect::<Vec<_>>();
      std::rc::Rc::new(entries)`,
    union: `let right = ${second}; let mut values = set.borrow().clone();
      for value in right.borrow().iter().cloned() { ${add("values", "value")} }
      ${handle("values")}`,
    intersection: subset(second, true),
    difference: subset(second, false),
  }[name];
  return `{ ${compare} ${setup} ${body} }`;
}

function subset(second, present) {
  return `let right = ${second};
    let right = right.borrow();
    let values = set.borrow().iter().filter(|value| ${contains("right", "value")} == ${present}).cloned().collect::<Vec<_>>();
    ${handle("values")}`;
}
