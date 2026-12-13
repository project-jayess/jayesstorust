import { join } from "jayess:array";
import { byteReference } from "./native-byte-types.js";
import { nativeType } from "./native-type.js";

export function usesByteBacking(shape) {
  return byteReference(shape) || (shape.item !== "" && usesByteBacking(nativeType(shape.item)));
}

// The handle tree keeps every buffer alive after the Jayess array borrow ends.
export function byteBacking(shape, holders) {
  if (byteReference(shape)) {
    const borrow = shape.form === "byteMut" ? "borrow_bytes_mut" : "borrow_bytes";
    return join(["runtime::", borrow, "(", holders, ")"], "");
  }
  const inner = nativeType(shape.item);
  if (shape.form === "option") {
    return join(["(", holders, ").as_ref().map(|item| ", byteBacking(inner, "item"), ")"], "");
  }
  if (shape.form === "vector" || shape.form === "slice") {
    return join(["(", holders, ").iter().map(|item| ", byteBacking(inner, "item"), ").collect::<Vec<_>>()"], "");
  }
  if (shape.form === "array") {
    return join(["std::array::from_fn::<_, ", shape.width, ", _>(|index| { let item = &(",
      holders, ")[index]; ", byteBacking(inner, "item"), " })"], "");
  }
  return byteBacking(inner, holders);
}
