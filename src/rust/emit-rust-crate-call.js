import { rustAggregateFields, rustReferencedScalar } from "../modules/rust-abi-types.js";
import { rustSizedBoxInner } from "../modules/rust-sized-box.js";
import { rustBorrowedOption, rustOptionInner } from "../modules/rust-option-type.js";
import { rustNestedSharedReference } from "../modules/rust-nested-reference.js";
import { rustResult } from "../modules/rust-result-type.js";
import { rustBorrowedBox } from "../modules/rust-borrowed-box.js";
import { emitRustCrateArguments } from "./emit-rust-crate-arguments.js";
import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitAggregate } from "./emit-object.js";
import { rustByteArrayLength, rustFixedArrayFields } from "../modules/rust-fixed-array.js";
import { isRustConvertedNumber } from "../modules/rust-number-types.js";
import { emitRustNumberResult } from "./emit-rust-number.js";
import { emitRustSequenceResult } from "./emit-rust-sequence-result.js";
import { rustIteratorItem } from "../modules/rust-iterator-type.js";
import { emitIteratorHandle } from "./emit-iterator-handle.js";
import { isMutableRustBytes } from "../modules/rust-byte-types.js";
import { rustSharedPointerResult } from "../modules/rust-shared-pointer.js";
import { rustBorrowedCow, rustCowContent } from "../modules/rust-cow-type.js";
import { emitRustCowResult } from "./emit-rust-cow.js";
import { rustValueWrapper } from "../modules/rust-value-wrapper.js";
import { emitRustGuardResult, emitRustWrapperResult } from "./emit-rust-wrapper-result.js";
import { rustBorrowGuard } from "../modules/rust-borrow-guard.js";
import { rustDictionaryResult } from "../modules/rust-dictionary-type.js";
import { emitRustDictionaryResult } from "./emit-rust-dictionary.js";
import { rustMapRows } from "../modules/rust-map-rows.js";
import { emitRustMapRowsResult } from "./emit-rust-map-rows.js";
import { rustCollection } from "../modules/rust-collection-type.js";
import { emitRustCollectionResult } from "./emit-rust-collection.js";
import { rustNativeTextResult } from "../modules/rust-native-text-type.js";
import { emitRustNativeTextResult } from "./emit-rust-native-text.js";
import { rustPoll } from "../modules/rust-poll-type.js";
import { emitRustPollResult } from "./emit-rust-poll.js";
import { rustPayloadEnum } from "../modules/rust-payload-enum.js";
import { emitRustPayloadEnumResult } from "./emit-rust-payload-enum.js";
import { emitRustOptionResult } from "./emit-rust-option.js";

const stringTypes = new Set(["String", "&str", "&'static str", "Box<str>"]);
const sliceTypes = new Set(["&[u8]", "&'static [u8]", "&Vec<u8>", "&'static Vec<u8>"]);

function resultValue(type, call, borrowed = false) {
  const nestedReference = rustNestedSharedReference(type);
  if (nestedReference) return resultValue(nestedReference, borrowed ? `*(${call})` : call, true);
  const text = rustNativeTextResult(type);
  if (text) return emitRustNativeTextResult(text, call);
  const guard = rustBorrowGuard(type);
  if (guard) return emitRustGuardResult(guard, call, borrowed, resultValue);
  const sum = rustPayloadEnum(type);
  if (sum) return emitRustPayloadEnumResult(sum, call, borrowed, resultValue);
  const poll = rustPoll(type);
  if (poll) return emitRustPollResult(poll, call, borrowed, resultValue);
  const borrowedBox = rustBorrowedBox(type);
  if (borrowedBox) return resultValue(borrowedBox, borrowed ? `*(${call})` : call, true);
  const wrapper = rustValueWrapper(type);
  if (wrapper) return emitRustWrapperResult(wrapper, call, borrowed, resultValue);
  const item = rustIteratorItem(type);
  if (item) {
    return emitIteratorHandle(`(${call}).fuse().map(|item| ${resultValue(item, "item")})`);
  }
  const boxed = rustSizedBoxInner(type);
  if (boxed) return resultValue(boxed, borrowed ? `&**(${call})` : `*(${call})`, borrowed);
  const shared = rustSharedPointerResult(type);
  if (shared) {
    const value = resultValue(shared.output, "shared_value.as_ref()", !shared.unsized);
    return `{ let shared_value = ${call}; ${value} }`;
  }
  const result = rustResult(type);
  if (result) {
    return `match ${call} {
      Ok(value) => ${resultValue(result.success, "value", borrowed || result.borrowed)},
      Err(error) => { ${emitThrow("error")} },
    }`;
  }
  const borrowedOption = rustBorrowedOption(type);
  const inner = rustOptionInner(borrowedOption ?? type);
  if (inner) return emitRustOptionResult(inner, call, borrowed || Boolean(borrowedOption), resultValue);
  const fields = rustAggregateFields(type);
  if (fields) {
    const names = fields.map((_, index) => `field_${index}`);
    const items = names.map((name) => `${name},`).join(" ");
    const fixedArray = rustFixedArrayFields(type);
    const shared = borrowed || type.startsWith("&");
    const pattern = fixedArray ? `[${items}]` : `(${items})`;
    const values = fields.map((field, index) => resultValue(field, names[index], shared));
    return `{ let ${pattern} = ${call};
      ${emitAggregate(values)} }`;
  }
  const cow = rustCowContent(rustBorrowedCow(type) ?? type);
  if (cow) return emitRustCowResult(cow, call, resultValue);
  const dictionary = rustDictionaryResult(type);
  if (dictionary) return emitRustDictionaryResult(dictionary, call, borrowed, resultValue);
  const map = rustMapRows(type);
  if (map) return emitRustMapRowsResult(map, call, borrowed, resultValue);
  const collection = rustCollection(type);
  if (collection) return emitRustCollectionResult(collection, call, borrowed, resultValue);
  if (borrowed) {
    if (type === "String") return `std::rc::Rc::<str>::from((${call}).as_str())`;
    if (type === "Box<str>") return `std::rc::Rc::<str>::from(&**(${call}))`;
    if (type === "Vec<u8>" || type === "Box<[u8]>") return emitBytesValue(`(${call}).to_vec()`);
    return emitRustSequenceResult(type, call, true, resultValue) ?? resultValue(type, `*(${call})`);
  }
  const scalar = rustReferencedScalar(type);
  if (scalar) return resultValue(scalar, `*(${call})`);
  if (stringTypes.has(type)) return `std::rc::Rc::<str>::from(${call})`;
  if (type === "&String" || type === "&'static String") return `std::rc::Rc::<str>::from((${call}).as_str())`;
  if (type === "char") return `std::rc::Rc::<str>::from((${call}).to_string())`;
  if (isRustConvertedNumber(type)) return emitRustNumberResult(type, call);
  if (type === "Vec<u8>") return emitBytesValue(call);
  if (type === "Box<[u8]>") return emitBytesValue(`(${call}).into_vec()`);
  if (sliceTypes.has(type) || isMutableRustBytes(type) || rustByteArrayLength(type) !== undefined) return emitBytesValue(`(${call}).to_vec()`);
  return emitRustSequenceResult(type, call, false, resultValue) ?? call;
}

export function emitRustCrateCall(target, args, actualTypes) {
  const { result } = target.rustSignature;
  const { setup, values } = emitRustCrateArguments(target, args, actualTypes);
  const call = `${target.rustPath}(${values.join(", ")})`;
  const output = resultValue(result, call);
  return `{ ${setup} let result = ${output}; result }`;
}
