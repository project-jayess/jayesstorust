import { arrayType, joinTypes, sequenceType, valueAlternatives } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { publicFieldSlots } from "../ast/class-field-slots.js";

function enumerate(name, element) {
  return [name, typedIntrinsic(`object.${name}`, 1, ([type], [source], fail) => {
    const values = valueAlternatives(type).flatMap((member) => {
      if (member?.kind === "record") return publicFieldSlots(member).map(({ type }) => type);
      if (member?.kind === "dictionary") return [member.element];
      fail(source, `object.${name} requires a fixed object or mutable object`);
    });
    return sequenceType(element(joinTypes(values)));
  })];
}

export const objectEnumerationBuiltins = [
  enumerate("keys", () => "string"),
  enumerate("values", (value) => value),
  enumerate("entries", (value) => arrayType(["string", value])),
];
