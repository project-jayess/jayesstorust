import { isUnionType } from "../semantic/value-types.js";
import { nativeContainerArgument } from "../semantic/native-container-argument.js";
import { nativeRecordFields } from "../semantic/native-record-fields.js";
import { emitNativeDictionarySnapshot } from "./emit-native-dictionary-argument.js";
import { emitNativeSequenceSnapshot } from "./emit-native-sequence-argument.js";
import { convertValue, matchUnion } from "./emit-union.js";
import { emitAggregate } from "./emit-object.js";

export function emitNativeContainerArgument(value, { source, optional, kind, element, type }) {
  const target = optional ? type.inner : type;
  const convertItem = (item, actual, expected = element) => {
    const adapter = nativeContainerArgument(actual, expected);
    return adapter ? convertValue(emitNativeContainerArgument(item, adapter), adapter.type, expected)
      : convertValue(item, actual, expected);
  };
  const snapshot = (input) => {
    if (isUnionType(source)) {
      return matchUnion(input, source, "row", (item, member) => convertItem(item, member, target));
    }
    if (kind === "array" || kind === "record") {
      const layout = kind === "record" ? nativeRecordFields(source, target)
        : source.fields.map(([, type], index) => ({ type, index, expected: target.fields[index][1] }));
      const fields = layout.map(({ type, index, expected }) => convertItem(`fields.${index}.clone()`, type, expected));
      return `{ let input = ${input}; let fields = input.borrow(); ${emitAggregate(fields)} }`;
    }
    const emit = kind === "dictionary" ? emitNativeDictionarySnapshot : emitNativeSequenceSnapshot;
    return emit(input, source, element, convertItem);
  };
  return optional ? `${value}.map(|items| ${snapshot("items")})` : snapshot(value);
}
