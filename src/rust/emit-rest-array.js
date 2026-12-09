import { emitScalarSlotRead } from "./emit-scalar-slot.js";

export function validArrayIndex(name) {
  return `${name} >= 0.0 && ${name}.fract() == 0.0 && ${name} < usize::MAX as f64`;
}

export function readRestIndex(array, index, member) {
  const { present, element } = member.restIndex;
  if (present) {
    const key = member.subscript.kind === "number" ? member.subscript.value : `(${index}) as usize`;
    return `{ let items = &(${array}); let value = items.borrow()[${key}].clone(); value }`;
  }
  return emitScalarSlotRead(`let items = &(${array}); let index = ${index};
    let value = if ${validArrayIndex("index")} { items.borrow().get(index as usize).cloned() } else { None };`, element);
}

export function writeRestIndex(array, index, value) {
  return `{ let items = ${array}; let index = ${index}; let value = ${value};
    assert!(${validArrayIndex("index")}, "Jayess assignment requires an existing array index");
    *items.borrow_mut().get_mut(index as usize).expect("Jayess assignment requires an existing array index") = value; }`;
}

export function copyRestTail(array, start) {
  return `std::rc::Rc::new(std::cell::RefCell::new(${array}.borrow().iter().skip(${start}).cloned().collect::<Vec<_>>()))`;
}
