import { emitThrow } from "./emit-exceptions.js";
import { percentDecoding } from "./percent-codec.js";

export { percentEncoder } from "./percent-codec.js";

export function percentDecoder(operation, form = false) {
  const decode = percentDecoding(form, emitThrow(`"${operation}: invalid percent escape"`),
    emitThrow(`"${operation}: invalid UTF-8"`));
  return `|part: &str| -> std::rc::Rc<str> { std::rc::Rc::from((${decode})(part)) }`;
}
