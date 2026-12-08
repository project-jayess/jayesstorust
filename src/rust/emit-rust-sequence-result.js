import { rustSequenceLayout } from "../modules/rust-sequence-type.js";

export function emitRustSequenceResult(type, call, borrowed, convertItem) {
  const layout = rustSequenceLayout(type);
  if (!layout || layout.item === "u8") return undefined;
  const owned = !borrowed && layout.owned;
  const sequence = owned && layout.boxed ? `(${call}).into_vec()` : call;
  const iterator = `(${sequence}).${owned ? "into_iter()" : "iter()"}`;
  const converted = convertItem(layout.item, "item", !owned);
  if (converted === (owned ? "item" : "*(item)")) {
    return `std::rc::Rc::new(${owned ? sequence : `(${call}).to_vec()`})`;
  }
  return `std::rc::Rc::new(${iterator}.map(|item| ${converted}).collect::<Vec<_>>())`;
}
