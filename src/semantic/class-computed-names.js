import { classMemberNames } from "../ast/class-member-name.js";

export function checkInheritedComputedNames(factory, fail) {
  const declared = new Map();
  for (const member of publicNames(factory)) {
    for (const name of classMemberNames(member)) declared.set(name, member);
  }
  for (let base = factory.baseClass; base; base = base.baseClass) {
    for (const member of publicNames(base)) {
      for (const name of classMemberNames(member)) {
        const local = declared.get(name);
        if (local && (local.computedNames || member.computedNames)) {
          fail(local, `Computed class name '${name}' overlaps an inherited member`);
        }
      }
    }
    for (const [name, member] of base.classMembers) {
      const local = factory.classMembers.get(name);
      if (local && (local.computedKey || member.computedKey)) {
        fail(local.name?.offset === undefined ? local : local.name, `Computed class name '${name}' overlaps an inherited static member`);
      }
    }
  }
}

function publicNames(factory) {
  return [...factory.fieldNames, ...factory.methodNames].filter(({ kind }) => kind !== "privateName");
}

export function classKeySelection(target, name, node, { fail, accessModuleState }) {
  if (!target.computedKey) return undefined;
  const { binding } = target.computedKey;
  if (binding?.type === undefined) fail(node, `Cannot use computed class member '${name}' before its key is initialized`);
  if (binding.type !== "string") fail(node, "Computed class keys require string values");
  accessModuleState();
  return { binding, name };
}
