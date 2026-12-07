import { appendArray } from "./emit-array-items.js";
import { emitClampedIndex } from "./emit-clamped-index.js";
import { rustType } from "./value-types.js";

export function emitArrayCopy(operation, args, types, { element }) {
  const operands = args.map((arg, index) => `let input_${index} = ${arg};`).join(" ");
  const append = (index, range) => appendArray(`input_${index}`, types[index], element, range);
  let copy;
  switch (operation) {
    case "array.slice":
      copy = `${emitClampedIndex("start", "input_1", operation)}
        ${args.length === 3 ? emitClampedIndex("end", "input_2", operation) : "let end = usize::MAX;"}
        ${append(0, ".skip(start).take(end.saturating_sub(start))")};`;
      break;
    case "array.concat":
      copy = `${append(0)}; ${append(1)};`;
      break;
    case "array.reverse":
      copy = `${append(0)}; output.reverse();`;
      break;
    default:
      throw new TypeError(`Unsupported array copy intrinsic: ${operation}`);
  }
  return `{ ${operands}
    let mut output = Vec::<${rustType(element)}>::new();
    ${copy}
    std::rc::Rc::new(output)
  }`;
}
