import { valueAlternatives } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

const searchable = new Set(["array", "vector", "sequence"]);

function search(name, result) {
  return [name, typedIntrinsic(`array.${name}`, 2, ([type], [source], fail) => {
    if (!valueAlternatives(type).every((member) => searchable.has(member?.kind))) {
      fail(source, `array.${name} requires an array or immutable sequence`);
    }
    return result;
  })];
}

export const arraySearchBuiltins = [search("indexOf", "number"), search("includes", "boolean")];
