import { arrayType, nullable, recordType } from "../semantic/value-types.js";
import { rustResultTypes } from "./rust-result-type.js";
import { splitRustTypeList } from "./rust-tuple-types.js";

const definitions = new Map([
  ["ControlFlow", {
    defaults: [undefined, "()"],
    variants: [["Break", "breakValue", 0], ["Continue", "continueValue", 1]],
  }],
  ["Bound", {
    defaults: [undefined],
    variants: [["Included", "included", 0], ["Excluded", "excluded", 0]],
    emptyVariant: "Unbounded",
  }],
]);

export function rustPayloadEnum(type) {
  const match = /^(&(?:'static )?)?(?:::)?(?:core|std)::ops::(\w+)<(.+)>$/u.exec(type);
  if (!match) return undefined;
  const [, reference, name, argumentsText] = match;
  const definition = definitions.get(name);
  if (!definition) return undefined;
  const { variants, defaults, emptyVariant } = definition;
  const argumentsList = splitRustTypeList(argumentsText);
  if (!argumentsList || argumentsList.length > defaults.length) return undefined;
  const types = defaults.map((fallback, index) => argumentsList[index] ?? fallback);
  if (types.includes(undefined)) return undefined;
  return {
    name, path: `::core::ops::${name}`, borrowed: Boolean(reference), emptyVariant,
    variants: variants.map(([tag, field, index]) => ({ tag, field, payload: types[index] })),
  };
}

export function payloadEnumShape({ variants }, convert) {
  const fields = variants.map(({ field, payload }) => [field, convert(payload)]);
  return fields.every(([, type]) => type !== undefined)
    ? recordType(fields.map(([field, type]) => [field, nullable(arrayType([type]))])) : undefined;
}

export function rustInputPayloadEnum(type) {
  const result = rustResultTypes(type);
  if (!result) return rustPayloadEnum(type);
  const { success, failure, borrowed } = result;
  return {
    name: "Result", path: "::core::result::Result", borrowed,
    variants: [
      { tag: "Ok", field: "ok", payload: success },
      { tag: "Err", field: "err", payload: failure },
    ],
  };
}
