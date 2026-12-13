import { join, mutable, push } from "jayess:array";
import { accept, expect, fail } from "./cursor.js";
import { classScope } from "./class-scope.js";
import { expressionReader } from "./expression.js";
import { bindParameters } from "./emit-parameters.js";
import { readArguments } from "./call-expression.js";
import { blockReader, openedBlock } from "./statement.js";

function baseCall(base, receiver, incoming) {
  if (base === "") { return ""; }
  return join(["runtime::initialize_instance(&", base, ", ", receiver, ".clone(), ", incoming, ");\n"], "");
}

export function emitClassConstructor(environment, member) {
  const target = environment.target.target;
  const base = environment.base.target;
  const start = join(["fn ", target, "_constructor(receiver: V, args: Vec<V>) -> V {\n"], "");
  if (member.body < 0) {
    return join([start, baseCall(base, "receiver", "args"), target, "_fields(receiver);\nV::Null\n}\n"], "");
  }

  const context = classScope(environment, member.body, false, false);
  const state = context.state;
  const receiver = context.receiver;
  const syntax = state.syntax;
  const read = expressionReader(state, blockReader(state));
  const parameters = bindParameters(state, member.args, read);
  const parts = mutable([start, "let ", receiver, " = receiver;\n", parameters]);
  expect(syntax, "{");
  if (base !== "") {
    if (!accept(syntax, "super")) { fail(syntax, "A derived constructor must begin with 'super(...)'"); }
    expect(syntax, "(");
    const incoming = readArguments(syntax, environment.base, read, true);
    expect(syntax, ";");
    push(parts, baseCall(base, receiver, incoming.code));
  }
  state.receiverReady = true;
  state.returnMode = "constructor";
  push(parts, join([target, "_fields(", receiver, ".clone());\n", openedBlock(state), "V::Null\n}\n"], ""));
  return join(parts, "");
}
