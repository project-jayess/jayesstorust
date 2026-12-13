import { join } from "jayess:array";
import { nativeResult } from "./emit-native-result.js";
import { nativeIterator } from "./native-iterator-type.js";
import { nativeType } from "./native-type.js";

export function emitNativeIterator(type) {
  const iterator = nativeIterator(type);
  if (iterator.item === "") { return ""; }
  const convert = nativeResult(nativeType(iterator.item), "item");
  const input = iterator.optional ? "items" : "result";
  const cursor = join(["runtime::native_iterator(", input, ", |item| ", convert, ")"], "");
  return iterator.optional ? join(["result.map_or(V::Null, |items| ", cursor, ")"], "") : cursor;
}
