import { rustAggregateFields } from "../modules/rust-abi-types.js";
import { rustSizedBoxInner } from "../modules/rust-sized-box.js";
import { rustOptionInner } from "../modules/rust-option-type.js";
import { rustCollection } from "../modules/rust-collection-type.js";
import { rustCowContent } from "../modules/rust-cow-type.js";
import { rustDictionary } from "../modules/rust-dictionary-type.js";
import { rustMapRows } from "../modules/rust-map-rows.js";
import { rustByteArrayLength } from "../modules/rust-fixed-array.js";
import { rustSharedPointer } from "../modules/rust-shared-pointer.js";
import { rustValueWrapper } from "../modules/rust-value-wrapper.js";
import { rustNativeText } from "../modules/rust-native-text-type.js";
import { rustPoll } from "../modules/rust-poll-type.js";
import { rustInputPayloadEnum } from "../modules/rust-payload-enum.js";

export function requiresRecursiveItemConversion(type) {
  const inner = rustOptionInner(type);
  if (inner) return inner === "()" || Boolean(rustOptionInner(inner)) || requiresRecursiveItemConversion(inner);
  return Boolean(rustPoll(type) || rustInputPayloadEnum(type) || rustCowContent(type) || rustValueWrapper(type) || rustDictionary(type) ||
    rustMapRows(type) || rustCollection(type) || rustSharedPointer(type) || rustAggregateFields(type) || rustByteArrayLength(type) !== undefined ||
    rustNativeText(type) || type.startsWith("Vec<") || type.startsWith("Box<[") || type === "Box<str>" || rustSizedBoxInner(type));
}
