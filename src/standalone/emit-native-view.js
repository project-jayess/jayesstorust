import { join } from "jayess:array";
import { nativeType, viewStorage } from "./native-type.js";
import { nativeOwner } from "./native-unsized.js";
import { byteReference } from "./native-byte-types.js";
import { byteView } from "./emit-byte-view.js";

export function usesNativeView(shape) {
  if (shape.form === "view" || byteReference(shape)) { return true; }
  return shape.item !== "" && usesNativeView(nativeType(shape.item));
}

export function usesExclusiveView(shape) {
  if (shape.form === "byteMut") { return true; }
  return shape.item !== "" && usesExclusiveView(nativeType(shape.item));
}

export function nativeViewDepth(shape) {
  const own = shape.form === "view" ? 1 : 0;
  return shape.item === "" ? own : own + nativeViewDepth(nativeType(shape.item));
}

export function nativeView(shape, backing, exclusive, remaining) {
  const item = nativeType(shape.item);
  if (byteReference(shape)) { return byteView(item, backing, exclusive); }
  if (shape.form === "view") {
    if (remaining >= 0) { return nativeView(viewStorage(shape), backing, exclusive, remaining - 1); }
    return item.form === "slice" ? join(["(", backing, ").as_slice()"], "") : backing;
  }
  if (shape.form === "option") {
    return join(["(", backing, exclusive ? ").as_mut()" : ").as_ref()", ".map(|item| ",
      nativeView(item, "item", exclusive, remaining), ")"], "");
  }
  if (shape.form === "vector" || shape.form === "slice") {
    return join(["(", backing, exclusive ? ").iter_mut()" : ").iter()",
      ".map(|item| ", nativeView(item, "item", exclusive, remaining), ").collect::<Vec<_>>()"], "");
  }
  if (shape.form === "array") {
    const array = join(["std::array::from_fn::<_, ", shape.width, ", _>"], "");
    if (exclusive) {
      return join(["{ let mut items = (", backing, ").iter_mut(); ", array, "(|_| { ",
        "let item = items.next().expect(\"native array width validated\"); ", nativeView(item, "item", true, remaining), " }) }"], "");
    }
    return join([array, "(|index| { let item = &(", backing, ")[index]; ",
      nativeView(item, "item", exclusive, remaining), " })"], "");
  }
  if (remaining >= 0) { return nativeView(item, backing, exclusive, remaining); }
  if (shape.form === "pin") {
    if (item.form === "view" || byteReference(item)) {
      return join(["std::pin::Pin::new(", nativeView(item, backing, exclusive, -1), ")"], "");
    }
    const pointee = nativeType(item.item);
    return nativeOwner(item.form, pointee, nativeView(pointee, backing, exclusive, -1), true);
  }
  return nativeOwner(shape.form, item, nativeView(item, backing, exclusive, -1));
}
