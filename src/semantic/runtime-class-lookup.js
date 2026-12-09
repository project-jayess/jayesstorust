import { knownMemberName } from "../ast/class-member-name.js";
import { publicFieldSlots } from "../ast/class-field-slots.js";
import { classDeclaration } from "./class-declarations.js";
import { classKeySelection } from "./class-computed-names.js";
import { typeName } from "./value-types.js";

export function runtimeClassLookup(symbols, object, receiver, member, mode) {
  if (!member || member.kind === "privateName") return undefined;
  const owner = member.superOwnerId;
  const instance = classDeclaration(symbols, owner ?? receiver?.classIdentity?.id);
  const start = owner ? instance?.factory.baseClass : instance?.factory ?? (!receiver && symbols.get(object.name));
  if (!start?.classMembers) return undefined;

  const name = knownMemberName(member);
  const fields = instance && !owner ? publicFieldSlots(receiver).map(({ name, type, index, keyIndex, keySource }) => ({
    name, keyIndex, keySource, slot: { index, type, slotType: type, sparse: receiver.sparse, required: receiver.sparse },
  })) : [];
  const knownFields = new Set(fields.filter(({ name }) => name !== undefined).map(({ name }) => name));
  const fixed = new Map();
  const runtime = [];
  for (let current = start; current; current = current.baseClass) {
    const declarations = instance ? classDeclaration(symbols, current.classIdentity.id) : undefined;
    const table = instance ? declarations.public : current.classMembers;
    for (const [name, target] of table) {
      if (!fixed.has(name) && !knownFields.has(name)) fixed.set(name, target);
    }
    for (const target of instance ? declarations.runtime : current.runtimeClassMembers) {
      runtime.push({ target, keySource: target.runtimeClassName.binding?.keySource });
    }
  }

  // A reserved literal always uses the existing fast path. Unrestricted keys cannot overlap it.
  if (name !== undefined && (fixed.has(name) || knownFields.has(name))) return undefined;
  const superAccess = Boolean(owner || object.superReceiver || object.runtimeSuper || member.computedSuper);
  if (superAccess && !runtime.length) return undefined;
  if (instance && mode !== "call" && !runtime.length) return undefined;
  if (name !== undefined && !runtime.length) return undefined;
  const candidates = name === undefined
    ? [...fields, ...[...fixed].map(([name, target]) => ({ name, target })), ...runtime]
    : [...fields.filter(({ name }) => name === undefined), ...runtime];
  return { candidates, receiver: Boolean(instance) };
}

export function checkRuntimeMemberKey(member, check, fail) {
  if (knownMemberName(member) !== undefined) return;
  const type = check(member.subscript);
  if (type !== "string") fail(member.subscript, `Class member keys require string values, got ${typeName(type)}`);
}

export function resolveRuntimeKey({ name, keyIndex, target }, node, context) {
  if (!target) return { name, keyIndex };
  if (target.runtimeClassName) {
    const { binding } = target.runtimeClassName;
    if (binding?.type !== "string") context.fail(node, "Cannot use a computed class member before its key is initialized");
    context.accessModuleState();
    return { binding };
  }
  return classKeySelection(target, name, node, context) ?? { name };
}
