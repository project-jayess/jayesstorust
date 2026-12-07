import { rustType } from "./value-types.js";
import { declarationTargets } from "../ast/binding-targets.js";

export function emitStorage(initializer) {
  const slots = initializer.body.flatMap(declarationTargets);
  if (!slots.length) return "";
  const declarations = slots.map(({ binding }) =>
    `    pub(crate) static ${binding.staticName}: std::cell::RefCell<Option<${rustType(binding.type)}>> = std::cell::RefCell::new(None);`);
  return `std::thread_local! {\n${declarations.join("\n")}\n}\n\n`;
}

export function readStatic(binding) {
  return `${binding.staticPath}.with(|slot| slot.borrow().as_ref().expect("Jayess module binding is uninitialized").clone())`;
}

export function writeStatic(binding, code, initialize = false) {
  const assignment = initialize
    ? "*slot.borrow_mut() = Some(value)"
    : '*slot.borrow_mut().as_mut().expect("Jayess module binding is uninitialized") = value';
  return `{ let value = ${code}; ${binding.staticName}.with(|slot| ${assignment}); }`;
}

export function emitInitialization(calls) {
  if (!calls.length) return "";
  const invoke = calls.map((call) => `        ${call}();`).join("\n");
  return `std::thread_local! {
    static JAYESS_INIT_STATE: std::cell::Cell<u8> = const { std::cell::Cell::new(0) };
}

fn jayess_initialize() {
    match JAYESS_INIT_STATE.with(|state| state.get()) {
        2 => return,
        1 => std::panic::resume_unwind(Box::new(("jayess:throw", String::from("Jayess module initialization did not complete")))),
        _ => (),
    }
    JAYESS_INIT_STATE.with(|state| state.set(1));
${invoke}
    JAYESS_INIT_STATE.with(|state| state.set(2));
}`;
}
