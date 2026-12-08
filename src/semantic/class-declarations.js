import { lowerClass } from "../ast/lower-class.js";
import { lowerClassStatics } from "../ast/lower-class-statics.js";
import { checkPrivateReceiver } from "./private-receiver.js";

const methodRegistry = Symbol("class methods");

export function classMethod(symbols, type, member, fail) {
  if (!member) return undefined;
  if (member.kind === "privateName" && !checkPrivateReceiver(type, member, fail)) return undefined;
  return symbols.get(methodRegistry)?.get(type?.classIdentity?.id)?.get(member.name);
}

export function installClasses(module, symbols, classes) {
  symbols.set(methodRegistry, classes);
  const factories = new Map();
  const initializers = new Map();
  for (const declaration of module.classes ?? []) {
    const { classIdentity, factory, fieldFunction, methodFunctions } = lowerClass(declaration, module.fail);
    const statics = lowerClassStatics(declaration);
    factory.classMembers = statics.members;
    symbols.set(declaration.staticReceiver, factory);
    factories.set(declaration, factory);
    initializers.set(declaration, statics.initializers);
    classes.set(classIdentity.id, methodFunctions);
    module.functions.push(factory, fieldFunction, ...methodFunctions.values(), ...statics.functions);
  }
  module.initializers = module.initializers.flatMap((statement) => statement.kind === "classInitialization"
    ? initializers.get(statement.declaration) : [statement]);
  for (const edge of module.exports) {
    if (edge.classDeclaration) edge.fn = factories.get(edge.classDeclaration);
  }
}

export function bindClassStatics(module) {
  for (const fn of module.functions) {
    for (const [name, member] of fn.classMembers ?? []) {
      if (!member.binding) continue;
      member.binding.classStaticField = true;
      fn.classMembers.set(name, member.binding);
    }
  }
}
