import { classMemberNames } from "../ast/class-member-name.js";

export function linkClassKeyChecks(module, symbols) {
  const factories = new Map(module.classes.map(({ name, classIdentity }) => [classIdentity.id, symbols.get(name.name)]));
  module.initializers = module.initializers.filter(({ value }) => {
    if (value?.kind !== "classKeyValidation") return true;
    const factory = factories.get(value.classId);
    value.groups = [classKeys(factory, false), classKeys(factory, true)].filter(({ runtime }) => runtime.length);
    return value.groups.length > 0;
  });
}

function classKeys(factory, classSide) {
  const fixed = new Set();
  const runtime = [];
  for (let current = factory; current; current = current.baseClass) {
    const members = classSide ? current.staticNames : [...current.fieldNames, ...current.methodNames, current.constructorName];
    for (const member of members) {
      if (!member || member.kind === "privateName") continue;
      if (member.runtimeName) runtime.push(member.keyBinding);
      else for (const name of classMemberNames(member)) fixed.add(name);
    }
  }
  return { fixed: [...fixed], runtime };
}

export function checkClassKeyValidation(expression, fail) {
  for (const group of expression.groups) {
    group.bindings = group.runtime.map(({ binding }) => {
      if (binding?.type !== "string") fail(expression, "Computed class keys require an initialized string value");
      return binding;
    });
  }
  return "null";
}
