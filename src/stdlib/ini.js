import { isUnionType, joinTypes, nullable } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { publicFieldSlots } from "../ast/class-field-slots.js";

const dictionary = (element) => ({ kind: "dictionary", element });
const section = dictionary("string");
export const iniDocument = dictionary(joinTypes(["string", section]));
const lookup = (name, result) => [name, {
  intrinsic: `ini.${name}`, parameterTypes: [iniDocument, "string"], returnType: nullable(result),
}];

function objectOf(type, accepts) {
  if (type?.kind === "dictionary") return accepts(type.element);
  return type?.kind === "record" && publicFieldSlots(type).every(({ type }) => accepts(type));
}

function entry(type) {
  if (isUnionType(type)) return type.members.every(entry);
  return type === "string" || objectOf(type, (value) => value === "string");
}

export const iniBuiltins = new Map([
  ["parse", { intrinsic: "ini.parse", parameterTypes: ["string"], returnType: iniDocument }],
  lookup("getValue", "string"),
  lookup("getSection", section),
  ["stringify", typedIntrinsic("ini.stringify", 1, ([source], [arg], fail) => {
    if (!objectOf(source, entry)) fail(arg, "ini.stringify requires an object with string values or string-valued sections");
    return "string";
  })],
]);
