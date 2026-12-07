import { emitThrow } from "./emit-exceptions.js";
import { emitIteratorHandle } from "./emit-iterator-handle.js";
import { convertValue } from "./emit-union.js";
import { emitIterCallback } from "./emit-iter-callback.js";

const values = (handle) => `std::iter::from_fn(move || ${handle}.borrow_mut().next())`;

function range([start, end, step]) {
  const invalid = emitThrow('"iter.range: expected finite bounds and a finite nonzero step"');
  const stalled = emitThrow('"iter.range: step cannot advance the range"');
  return `{
    let start: f64 = ${start}; let end: f64 = ${end}; let step: f64 = ${step};
    if ![start, end, step].into_iter().all(f64::is_finite) || step == 0.0 { ${invalid} }
    let mut next = start;
    let mut stalled = false;
    ${emitIteratorHandle(`std::iter::from_fn(move || {
      if (step > 0.0 && next >= end) || (step < 0.0 && next <= end) { return None; }
      if stalled { ${stalled} }
      let value = next;
      next += step;
      stalled = next == value;
      Some(value)
    })`)}
  }`;
}

export function emitIter(operation, args, types, result) {
  const [first, second] = args;
  const element = types[0].element;
  switch (operation) {
    case "iter.range": return range(args);
    case "iter.next": return `{ let iterator = ${first};
      let item = iterator.borrow_mut().next();
      ${element === "null" ? "let _ = item;" : element.kind === "nullable" ? "item.flatten()" : "item"} }`;
    case "iter.toArray":
      return `{ let iterator = ${first}; std::rc::Rc::new(${values("iterator")}.collect::<Vec<_>>()) }`;
    case "iter.take":
      return `{ let iterator = ${first}; let count: f64 = ${second};
        if count.fract() != 0.0 || count < 0.0 || count >= usize::MAX as f64 {
          ${emitThrow('"iter.take: expected a nonnegative whole count in range"')}
        }
        std::rc::Rc::new(${values("iterator")}.take(count as usize).collect::<Vec<_>>())
      }`;
    case "iter.chain": {
      const left = convertValue("item", element, result.element);
      const right = convertValue("item", types[1].element, result.element);
      return `{ let left = ${first}; let right = ${second};
        ${emitIteratorHandle(`${values("left")}.map(|item| ${left}).chain(${values("right")}.map(|item| ${right}))`)}
      }`;
    }
    default: return emitIterCallback(operation, args, types, values);
  }
}
