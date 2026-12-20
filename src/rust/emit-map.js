import { collectionMember } from "../semantic/collection-member.js";
import { emitMapBulk, mapInsert } from "./emit-map-bulk.js";
import { emitAggregate } from "./emit-object.js";
import { orderedCollectionRuntime } from "./ordered-collection-runtime.js";
import { convertValue } from "./emit-union.js";
import { rustType } from "./value-types.js";

function emptyMap() {
  const member = rustType(collectionMember);
  return `std::rc::Rc::new(std::cell::RefCell::new(Vec::<(${member}, ${member})>::new()))`;
}

export function emitMap(operation, [input, second, third], types) {
  const name = operation.slice("map.".length);
  const compare = `use crate::jayess_same_member as same_member; ${orderedCollectionRuntime}`;
  if (name === "create") return emptyMap();
  if (name === "fromEntries") return `{
    ${compare} let map = ${emptyMap()};
    { ${emitMapBulk(input, types[0], false)} }
    map
  }`;
  if (["setAll", "deleteAll"].includes(name)) return `{
    ${compare} let map = ${input};
    { ${emitMapBulk(second, types[1], name === "deleteAll")} }
    map
  }`;
  const key = second === undefined ? "" : `${compare} let key = ${convertValue(second, types[1], collectionMember)};`;
  const body = {
    get: "let value = map.borrow().iter().find(|(item, _)| same_member(item, &key)).and_then(|(_, value)| value.clone()); value",
    set: `let value = ${third === undefined ? "()" : convertValue(third, types[2], collectionMember)};
      { let mut entries = map.borrow_mut(); ${mapInsert} } map`,
    has: "let found = map.borrow().iter().any(|(item, _)| same_member(item, &key)); found",
    deleteKey: `let mut entries = map.borrow_mut();
      if let Some(index) = entries.iter().position(|(item, _)| same_member(item, &key)) { entries.remove(index); true } else { false }`,
    clear: "map.borrow_mut().clear(); map",
    size: "let size = map.borrow().len() as f64; size",
    keys: snapshot("key.clone()"),
    values: snapshot("value.clone()"),
    entries: snapshot(emitAggregate(["key.clone()", "value.clone()"])),
  }[name];
  return `{ let map = ${input}; ${key} ${body} }`;
}

function snapshot(result) {
  return `let entries = map.borrow().iter().map(|(key, value)| ${result}).collect::<Vec<_>>();
    std::rc::Rc::new(entries)`;
}
