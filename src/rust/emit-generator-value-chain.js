import { emitIteratorHandle } from "./emit-iterator-handle.js";
import { emitAggregate } from "./emit-object.js";
import { convertValue } from "./emit-union.js";
import { rustType } from "./value-types.js";

export function emitGeneratorValueChain(expression, emit) {
  const [[, output], [, handler]] = expression.type.fields;
  const [[, later]] = expression.prepare.type.result.fields;
  const firstItem = convertValue("item", expression.items.type.element, output.element);
  const laterItem = convertValue("item", later.element, output.element);
  const iterator = emitIteratorHandle(`std::iter::from_fn(move || {
    if let Some(active) = &first {
      if let Some(item) = active.borrow_mut().next() { return Some(${firstItem}); }
      first = None;
      let pair = prepare.take().expect("generator value stage already started")();
      let fields = pair.borrow();
      pending = Some(fields.0.clone());
      *ready.borrow_mut() = Some(fields.1.clone());
    }
    pending.as_ref()?.borrow_mut().next().map(|item| ${laterItem})
  })`);
  return `{
    let mut first = Some(${emit(expression.items, false)});
    let mut prepare = Some(${emit(expression.prepare, false)});
    let mut pending = None;
    let result = std::rc::Rc::new(std::cell::RefCell::new(None::<${rustType(handler)}>));
    let ready = result.clone();
    let resume: ${rustType(handler)} = std::rc::Rc::new(move || {
      let continuation = result.borrow().as_ref().expect("generator value resumed before its final stage").clone();
      continuation()
    });
    ${emitAggregate([iterator, "resume"])}
  }`;
}
