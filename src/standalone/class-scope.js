import { cursor } from "./cursor.js";
import { declare, scope } from "./symbols.js";
import { emptyTextAliases } from "./text-choices.js";
import { addShape } from "./shape-plan.js";

export function classScope(environment, offset, classSide, receiverReady = true, callable = "") {
  const module = environment.module;
  const state = scope(cursor(module.tokens, module.filename, offset, module.path), environment.members, emptyTextAliases, environment.analysis);
  state.classOwner = environment.target.target;
  state.classBase = environment.base.target;
  state.privateNames = environment.privateNames;
  state.receiverReady = receiverReady;
  const shape = callable === "" ? -1 : addShape(state.shapes, "receiver", "", callable);
  const receiver = declare(state, "@this", false, classSide ? "class" : "record", -1, classSide ? state.classOwner : "", shape);
  return { state, receiver };
}
