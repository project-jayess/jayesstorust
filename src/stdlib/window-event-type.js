import { nullable, recordType } from "../semantic/value-types.js";

export const windowEvent = recordType([
  ["type", "string"],
  ...["width", "height", "scaleFactor", "x", "y"].map((name) => [name, nullable("number")]),
  ...["key", "button", "text"].map((name) => [name, nullable("string")]),
  ...["deltaX", "deltaY"].map((name) => [name, nullable("number")]),
  ["deltaMode", nullable("string")],
  ...["ctrlKey", "shiftKey", "altKey", "metaKey", "isComposing"].map((name) => [name, "boolean"]),
]);

export function projectWindowInput(names) {
  return { projectedFields: names.map((name) => {
    const type = windowEvent.fields.find(([field]) => field === name)[1];
    return {
      name,
      type,
      ...(type === "boolean" ? { default: { kind: "boolean", value: false } }
        : name === "type" ? {} : { default: { kind: "null" } }),
    };
  }) };
}
