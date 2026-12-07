import { iterationPlan } from "../semantic/check-iteration.js";
import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitValueIterator } from "./emit-value-iterator.js";

const checkedIndex = (operation) => `|value: f64| {
  if value.fract() != 0.0 || value < 0.0 || value >= usize::MAX as f64 {
    ${emitThrow(`"${operation}: expected a nonnegative whole size or offset in range"`)}
  }
  value as usize
}`;

function emitBufferRange(operation, [buffer, offset, value]) {
  const write = operation === "buffer.write";
  const result = write
    ? `if !std::rc::Rc::ptr_eq(&buffer, &value) {
        buffer.borrow_mut()[start..end].copy_from_slice(&value.borrow());
      }
      buffer`
    : `let copied = buffer.borrow()[start..end].to_vec();
      ${emitBytesValue("copied")}`;
  return `{
    let buffer = ${buffer}; let offset = ${offset}; let value = ${value};
    let index = ${checkedIndex(operation)};
    let start = index(offset);
    let size = ${write ? "value.borrow().len()" : "index(value)"};
    let length = buffer.borrow().len();
    let Some(end) = start.checked_add(size).filter(|&end| end <= length) else {
      ${emitThrow(`"${operation}: range is outside the buffer"`)}
    };
    ${result}
  }`;
}

export function emitBuffer(operation, args, types) {
  const [value] = args;
  const allocationError = emitThrow(`"${operation}: result is too large"`);
  switch (operation) {
    case "buffer.fromBytes":
    case "buffer.toBytes":
      return value;
    case "buffer.create":
      return `{
        let index = ${checkedIndex(operation)};
        let size = index(${value});
        let mut bytes = Vec::new();
        bytes.try_reserve_exact(size).unwrap_or_else(|_| { ${allocationError} });
        bytes.resize(size, 0_u8);
        ${emitBytesValue("bytes")}
      }`;
    case "buffer.read":
    case "buffer.write":
      return emitBufferRange(operation, args);
    case "buffer.concat": {
      const plan = iterationPlan("of", types[0]);
      if (plan.iteration.types?.length === 0) return `{ let _ = ${value}; ${emitBytesValue("Vec::<u8>::new()")} }`;
      return `{
        let buffers = ${value};
        let mut bytes = Vec::new();
        for buffer in ${emitValueIterator("buffers", plan.iteration, plan.element)} {
          let buffer = buffer.borrow();
          bytes.try_reserve(buffer.len()).unwrap_or_else(|_| { ${allocationError} });
          bytes.extend_from_slice(&buffer);
        }
        ${emitBytesValue("bytes")}
      }`;
    }
    default: throw new TypeError(`Unsupported buffer intrinsic: ${operation}`);
  }
}
