import { join, push } from "jayess:array";
import { cursor } from "./cursor.js";
import { expressionReader } from "./expression.js";
import { emitCallableBody } from "./emit-callable-body.js";
import { blockReader } from "./statement.js";
import { scope } from "./symbols.js";
import { emptyTextAliases } from "./text-choices.js";

export function emitFunction(module, members, declaration, target, analysis) {
  const state = scope(cursor(module.tokens, module.filename, declaration.body, module.path), members, emptyTextAliases, analysis);
  const readBlock = blockReader(state);
  const body = emitCallableBody(state, declaration.args, declaration.asynchronous, expressionReader(state, readBlock),
    readBlock, false, declaration.generating, target);
  push(analysis.workers.functions, { target, asynchronous: declaration.asynchronous,
    generating: declaration.generating, effects: state.effects });
  return join(["fn ", target, "(args: Vec<V>) -> V {\n", body, "\n}\n"], "");
}
