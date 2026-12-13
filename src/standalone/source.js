import { mutable } from "jayess:array";
import { readModule } from "./module.js";
import { emit } from "./emitter.js";
import { nativePlan } from "./native-import-plan.js";

export function transpile(source = "") {
  const modules = mutable([readModule(source, "<source>")]);
  return emit(modules, nativePlan()).rust;
}
