import { rustSequenceElement, rustSequenceItem } from "../modules/rust-abi-types.js";
import { rustOptionInner } from "../modules/rust-option-type.js";
import { isRustConvertedNumber } from "../modules/rust-number-types.js";
import { emitRustNumberResult } from "./emit-rust-number.js";
import { requiresRecursiveItemConversion } from "./rust-sequence-item-conversion.js";

export function emitRustSequenceResult(type, call, borrowed, convertItem) {
  const element = rustSequenceElement(type);
  if (!element) return undefined;
  const boxed = !borrowed && type.startsWith("Box");
  const owned = boxed || (!borrowed && type.startsWith("Vec"));
  const sequence = boxed ? `(${call}).into_vec()` : call;
  const iterator = `(${sequence}).${owned ? "into_iter()" : "iter()"}`;
  const item = rustSequenceItem(type);
  const inner = rustOptionInner(item);
  const scalar = inner ?? item;

  if (requiresRecursiveItemConversion(item)) {
    const converted = convertItem(item, "item", !owned);
    return `std::rc::Rc::new(${iterator}.map(|item| ${converted}).collect::<Vec<_>>())`;
  }
  if (isRustConvertedNumber(scalar)) {
    const number = emitRustNumberResult(scalar, inner ? "number" : "item");
    const convert = inner ? `item.map(|number| ${number})` : number;
    const items = owned ? iterator : `${iterator}.copied()`;
    return `std::rc::Rc::new(${items}.map(|item| ${convert}).collect::<Vec<_>>())`;
  }
  if (element === "string" || element.inner === "string") {
    const text = scalar === "char" ? "text.to_string()"
      : owned ? "text" : scalar === "String" ? "text.as_str()" : "*text";
    const convert = inner
      ? `|item| item${owned ? "" : ".as_ref()"}.map(|text| std::rc::Rc::<str>::from(${text}))`
      : `|text| std::rc::Rc::<str>::from(${text})`;
    return `std::rc::Rc::new(${iterator}.map(${convert}).collect::<Vec<_>>())`;
  }
  return `std::rc::Rc::new(${owned ? sequence : `(${call}).to_vec()`})`;
}
