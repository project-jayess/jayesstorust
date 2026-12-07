export const opaqueHandleType = "std::rc::Rc<dyn std::any::Any>";

export function eraseHandle(value) {
  return `(std::rc::Rc::new(${value}) as ${opaqueHandleType})`;
}

export function borrowHandle(binding, payload, kind) {
  return `${binding}.downcast_ref::<${payload}>().expect("invalid Jayess ${kind} handle")`;
}
