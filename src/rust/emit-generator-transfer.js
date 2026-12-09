import { encodeIteratorPayload } from "./emit-completion-value.js";

const marker = '"jayess:generator-transfer"';

export function emitGeneratorReturn(value, type) {
  return emitGeneratorCompletion(encodeIteratorPayload(value, type));
}

export function emitGeneratorCompletion(value) {
  return `std::panic::resume_unwind(Box::new(crate::JayessReturnSignal::new(${value})));`;
}

export function generatorReturnValue(payload) {
  return `${payload}.downcast_ref::<crate::JayessReturnSignal>().map(|signal| signal.take())`;
}

export function emitGeneratorTransfer({ target, breaking }) {
  return `std::panic::resume_unwind(Box::new((${marker}, ${target}_usize, ${breaking})));`;
}

export function emitGeneratorPull(target, value = "item") {
  return `match std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| active.borrow_mut().next())) {
    Ok(Some(item)) => return Some(${value}),
    Ok(None) => {},
    Err(payload) => match payload.downcast_ref::<(&'static str, usize, bool)>() {
      Some(&(${marker}, ${target}, true)) => return None,
      Some(&(${marker}, ${target}, false)) => {},
      _ => std::panic::resume_unwind(payload),
    },
  }`;
}

