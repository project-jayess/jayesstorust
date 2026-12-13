import { join } from "jayess:array";
import { endsWith, indexOf, slice, split, startsWith, trim } from "jayess:string";

function rangeItem(type) {
  for (const item of ["char", "i8", "i16", "i32", "i64", "i128", "isize", "u8", "u16", "u32", "u64", "u128", "usize"]) {
    if (item === type) { return type; }
  }
  return "";
}

function generic(type) {
  const input = trim(type);
  const open = indexOf(input, "<");
  if (open < 0 || !endsWith(input, ">")) { return { name: "", item: "" }; }
  const base = trim(slice(input, 0, open));
  var end = -1;
  for (const character of input) { end = end + 1; }
  return { name: startsWith(base, "::") ? slice(base, 2) : base, item: trim(slice(input, open + 1, end)) };
}

function iteratorItem(shape) {
  for (const name of split("Range RangeInclusive RangeFrom", " ")) {
    if (shape.name === name || shape.name === join(["std::ops::", name], "") || shape.name === join(["core::ops::", name], "")) {
      return rangeItem(shape.item);
    }
  }
  for (const name of split("Take Skip StepBy Rev Fuse Peekable", " ")) {
    if (shape.name === name || shape.name === join(["std::iter::", name], "") || shape.name === join(["core::iter::", name], "")) {
      return iteratorItem(generic(shape.item));
    }
  }
  return "";
}

export function nativeIterator(type) {
  const shape = generic(type);
  const optional = shape.name === "Option" || shape.name === "std::option::Option" || shape.name === "core::option::Option";
  return { item: iteratorItem(optional ? generic(shape.item) : shape), optional };
}
