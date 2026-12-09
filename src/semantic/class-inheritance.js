import { callSymbol } from "./namespace-bindings.js";
import { baseInitializerName } from "../ast/class-constructor-stages.js";
import { checkInheritedComputedNames } from "./class-computed-names.js";

export function linkClassBases(module, symbols) {
  const { classes = [] } = module;
  const local = new Set(classes.map(({ name }) => symbols.get(name.name)));
  for (const { name, base, staticSuper } of classes) {
    if (!base) continue;
    const parent = callSymbol(symbols, base, module.fail);
    if (parent?.classRole !== "constructor") {
      module.fail(base, "A base class must name a Jayess class");
    }
    if (local.has(parent) && parent.name.offset >= name.offset) {
      module.fail(base, "A base class must be declared before its derived class");
    }
    const factory = symbols.get(name.name);
    factory.baseClass = parent;
    checkInheritedComputedNames(factory, module.fail);
    factory.classIdentity.ancestors = [parent.classIdentity.id, ...(parent.classIdentity.ancestors ?? [])];
    symbols.set(staticSuper, parent);
    symbols.set(baseInitializerName(name.offset), parent.initializeInstance);
  }
}
