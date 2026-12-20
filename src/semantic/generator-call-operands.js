import { isFunctionType } from "./value-types.js";
import { knownMemberName } from "../ast/class-member-name.js";
import { expressMethod } from "../stdlib/express.js";

export function checkGeneratorBindingCapture(expression, context, check) {
  const { source, selection, callee } = expression;
  const local = context.hasBinding(source.name);
  const symbol = local ? undefined : context.callSymbol(source);
  const symbolic = !local && (callee ? !symbol?.staticName : Boolean(symbol?.specialize));
  selection.dynamic = !symbolic;
  if (symbolic) return "null";
  const { member, ...object } = source;
  if (callee && local && member) {
    const receiver = check(object);
    if (expressMethod(receiver, knownMemberName(member)) || context.classMethod(receiver, member) ||
        context.runtimeClassLookup(source, receiver, member, "call")) {
      selection.receiverMember = member;
      expression.value = object;
      return receiver;
    }
  }
  expression.value = member ? { kind: "member", object, member: { ...member }, offset: source.offset } : object;
  const type = check(expression.value);
  if (callee && !isFunctionType(type)) {
    const name = member ? `${source.name}.${knownMemberName(member)}` : source.name;
    context.fail(source, `Binding '${name}' is not callable`);
  }
  return type;
}

export function restoreGeneratorCallOperands(call) {
  if (call.savedCallee?.selection.dynamic) {
    const { selection, saved } = call.savedCallee;
    call.callee = selection.receiverMember ? { ...saved, member: selection.receiverMember } : saved;
  }
  if (call.args.some(({ kind }) => kind === "generatorCallArgument")) {
    call.args = call.args.map((arg) => arg.kind === "generatorCallArgument"
      ? (arg.selection.dynamic ? arg.saved : arg.source) : arg);
  }
}
