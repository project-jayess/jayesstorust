import { isFunctionType } from "./value-types.js";

export function checkGeneratorCallCapture(expression, context, check) {
  const { source, selection, callee } = expression;
  const local = context.hasBinding(source.name);
  const symbol = local ? undefined : context.callSymbol(source);
  const symbolic = !local && (callee ? !symbol?.staticName : Boolean(symbol?.specialize));
  selection.dynamic = !symbolic;
  if (symbolic) return "null";
  const { member, ...object } = source;
  expression.value = member ? { kind: "member", object, member: { ...member }, offset: source.offset } : object;
  const type = check(expression.value);
  if (callee && !isFunctionType(type)) {
    const name = member ? `${source.name}.${member.name}` : source.name;
    context.fail(source, `Binding '${name}' is not callable`);
  }
  return type;
}

export function restoreGeneratorCallOperands(call) {
  if (call.savedCallee?.selection.dynamic) call.callee = call.savedCallee.saved;
  if (call.args.some(({ kind }) => kind === "generatorCallArgument")) {
    call.args = call.args.map((arg) => arg.kind === "generatorCallArgument"
      ? (arg.selection.dynamic ? arg.saved : arg.source) : arg);
  }
}
