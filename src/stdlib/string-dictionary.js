import { publicFieldSlots } from "../ast/class-field-slots.js";

export const stringDictionary = { kind: "dictionary", element: "string" };

export function isStringRecord(type) {
  return type?.kind === "record" && publicFieldSlots(type).every(({ type }) => type === "string");
}
