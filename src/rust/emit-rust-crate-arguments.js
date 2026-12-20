import { rustAggregateFields, rustReferencedScalar } from "../modules/rust-abi-types.js";
import { rustSizedBoxInner } from "../modules/rust-sized-box.js";
import { rustBorrowedOption, rustOptionInner } from "../modules/rust-option-type.js";
import { convertValue } from "./emit-union.js";
import { rustBorrowedBox } from "../modules/rust-borrowed-box.js";
import { rustType } from "./value-types.js";
import { nativeContainerArgument } from "../semantic/native-container-argument.js";
import { emitNativeContainerArgument } from "./emit-native-container-argument.js";
import { rustByteArrayLength, rustFixedArrayFields } from "../modules/rust-fixed-array.js";
import { prepareFixedByteArgument } from "./emit-fixed-byte-argument.js";
import { isRustConvertedNumber } from "../modules/rust-number-types.js";
import { emitRustNumberArgument } from "./emit-rust-number.js";
import { emitRustCharArgument } from "./emit-rust-char.js";
import { rustBorrowedTuple } from "../modules/rust-tuple-types.js";
import { isMutableRustBytes } from "../modules/rust-byte-types.js";
import { borrowRustBytes, prepareRustByteBorrow } from "./emit-rust-byte-borrow.js";
import { prepareRustSequenceArgument } from "./emit-rust-sequence-argument.js";
import { rustSharedPointer } from "../modules/rust-shared-pointer.js";
import { rustBorrowedCow, rustCowContent } from "../modules/rust-cow-type.js";
import { emitRustCowArgument } from "./emit-rust-cow.js";
import { rustValueWrapper } from "../modules/rust-value-wrapper.js";
import { rustDictionary } from "../modules/rust-dictionary-type.js";
import { prepareRustDictionary } from "./emit-rust-dictionary.js";
import { rustMapRows } from "../modules/rust-map-rows.js";
import { prepareRustMapRows } from "./emit-rust-map-rows.js";
import { rustCollection } from "../modules/rust-collection-type.js";
import { prepareRustCollection } from "./emit-rust-collection.js";
import { rustNativeText } from "../modules/rust-native-text-type.js";
import { prepareRustNativeText } from "./emit-rust-native-text.js";
import { rustPoll } from "../modules/rust-poll-type.js";
import { prepareRustPollArgument } from "./emit-rust-poll.js";
import { rustInputPayloadEnum } from "../modules/rust-payload-enum.js";
import { prepareRustPayloadEnumArgument } from "./emit-rust-payload-enum.js";
import { prepareRustOptionArgument } from "./emit-rust-option.js";
import { isRustWindow } from "../modules/rust-window-type.js";

// A field of an optional tuple carries the tuple's presence in an outer Option.
function prepare(type, value, setup, lifted = false) {
  const text = rustNativeText(type);
  if (text) return prepareRustNativeText(text, value, setup, lifted);
  const wrapper = rustValueWrapper(type);
  const shared = rustSharedPointer(type);
  const poll = rustPoll(type);
  const sum = rustInputPayloadEnum(type);
  const borrowedOwned = rustBorrowedBox(type) ?? rustBorrowedCow(type) ?? rustBorrowedOption(type);
  if (type === "&String" || type.startsWith("&Vec<") || rustBorrowedTuple(type) || rustReferencedScalar(type) ||
      wrapper?.borrowed || shared?.borrowed || poll?.borrowed || sum?.borrowed || borrowedOwned) {
    const storage = `${value}_owned`;
    const converted = prepare(borrowedOwned ?? type.slice(1), value, setup, lifted);
    setup.push(`let ${storage} = ${converted};`);
    return lifted ? `${storage}.as_ref()` : `&${storage}`;
  }
  if (poll) return prepareRustPollArgument(poll.inner, value, setup, lifted, prepare);
  if (sum) return prepareRustPayloadEnumArgument(sum, value, setup, lifted, prepare);
  if (wrapper) {
    const converted = prepare(wrapper.input, value, setup, lifted);
    return lifted ? `(${converted}).map(${wrapper.constructor})` : `${wrapper.constructor}(${converted})`;
  }
  const boxed = rustSizedBoxInner(type);
  if (boxed) {
    const decoded = prepare(boxed, value, setup, lifted);
    return lifted ? `(${decoded}).map(Box::new)` : `Box::new(${decoded})`;
  }
  if (shared) {
    const converted = prepare(shared.input, value, setup, lifted);
    return lifted ? `(${converted}).map(${shared.constructor})` : `${shared.constructor}(${converted})`;
  }
  const inner = rustOptionInner(type);
  if (inner) return prepareRustOptionArgument(inner, value, setup, lifted, prepare);
  const cow = rustCowContent(type);
  if (cow) return emitRustCowArgument(cow, value, setup, lifted, prepare);
  const dictionary = rustDictionary(type);
  if (dictionary) return prepareRustDictionary(dictionary, value, setup, lifted, prepare);
  const map = rustMapRows(type);
  if (map) return prepareRustMapRows(map, value, setup, lifted, prepare);
  const collection = rustCollection(type);
  if (collection) return prepareRustCollection(collection, value, setup, lifted, prepare);
  const byteLength = rustByteArrayLength(type);
  if (byteLength !== undefined) return prepareFixedByteArgument(type, byteLength, value, setup, lifted);
  if (isRustConvertedNumber(type)) return emitRustNumberArgument(type, value, lifted);
  if (type.startsWith("&[") && rustFixedArrayFields(type)) {
    const converted = prepare(type.slice(1), value, setup, lifted);
    const storage = `${value}_array`;
    setup.push(`let ${storage} = ${converted};`);
    return lifted ? `${storage}.as_ref()` : `&${storage}`;
  }
  const tuple = rustAggregateFields(type);
  if (tuple) {
    const fixedArray = type.startsWith("[");
    if (tuple.length === 0) return lifted ? `${value}.as_ref().map(|_| [])` : "[]";
    const names = tuple.map((_, index) => `${value}_${index}`);
    const pattern = names.map((name) => `${name},`).join(" ");
    const fields = tuple.map((_, index) => {
      const field = `fields.${index}.clone()`;
      return lifted ? `Some(${field}),` : `${field},`;
    }).join(" ");
    const snapshot = (source) => `{ let fields = ${source}.borrow(); (${fields}) }`;
    const input = lifted ? `match ${value}.as_ref() {
      Some(value) => ${snapshot("value")},
      None => (${tuple.map(() => "None,").join(" ")}),
    }` : snapshot(value);
    setup.push(`let (${pattern}) = ${input};`);
    const converted = tuple.map((field, index) => prepare(field, names[index], setup, lifted));
    const items = converted.map((field) => lifted ? `(${field})?,` : `${field},`).join(" ");
    const result = fixedArray ? `[${items}]` : `(${items})`;
    return lifted ? `(|| Some(${result}))()` : result;
  }
  if (type === "&str") return lifted ? `${value}.as_deref()` : `&*${value}`;
  if (type === "String") return lifted ? `${value}.as_ref().map(|text| text.to_string())` : `${value}.to_string()`;
  if (type === "char") return lifted ? `${value}.as_ref().map(|text| ${emitRustCharArgument("text")})` : emitRustCharArgument(value);
  if (type === "Box<str>") return lifted ? `${value}.as_deref().map(Box::<str>::from)` : `Box::<str>::from(&*${value})`;
  const sequence = prepareRustSequenceArgument(type, value, setup, lifted, prepare);
  if (sequence) return sequence;
  if (type === "Vec<u8>" || type === "Box<[u8]>") {
    const copy = (bytes) => `${borrowRustBytes(bytes)}.clone()${type.startsWith("Box") ? ".into_boxed_slice()" : ""}`;
    return lifted ? `${value}.as_ref().map(|bytes| ${copy("bytes")})` : copy(value);
  }
  if (type === "&[u8]" || isMutableRustBytes(type)) return prepareRustByteBorrow(type, value, setup, lifted);
  return value;
}

export function emitRustCrateArguments(target, args, actualTypes) {
  const { parameters } = target.rustSignature;
  const names = args.map((_, index) => `arg_${index}`);
  const setup = args.map((code, index) => `let ${names[index]} = ${code};`);
  const values = parameters.map((type, index) => {
    const name = names[index];
    if (isRustWindow(type)) return `crate::jayess_window::native_window(&${name})`;
    const expected = target.parameterTypes[index];
    const adapter = nativeContainerArgument(actualTypes[index], expected);
    const value = adapter ? emitNativeContainerArgument(name, adapter) : name;
    let unboxed = type;
    for (let inner; (inner = rustBorrowedBox(unboxed) ?? rustSizedBoxInner(unboxed) ??
        rustSharedPointer(unboxed)?.input ?? rustValueWrapper(unboxed)?.input);) {
      unboxed = inner;
    }
    if (rustOptionInner(unboxed) || rustBorrowedOption(unboxed) || rustPoll(unboxed)) {
      setup.push(`let ${name}: ${rustType(expected)} = ${convertValue(value, adapter?.type ?? actualTypes[index], expected)};`);
    } else if (adapter) {
      setup.push(`let ${name}: ${rustType(adapter.type)} = ${value};`);
    }
    return prepare(type, name, setup);
  });
  return { setup: setup.join(" "), values };
}
