import { lowerClass } from "../ast/lower-class.js";
import { lowerClassStatics } from "../ast/lower-class-statics.js";
import { checkPrivateReceiver } from "./private-receiver.js";
import { classMemberNames, knownMemberName } from "../ast/class-member-name.js";

const classRegistry = Symbol("classes");

export function classDeclaration(symbols, id) {
  return symbols.get(classRegistry)?.get(id);
}

export function classMethod(symbols, type, member, fail) {
  if (!member) return undefined;
  if (member.kind === "privateName") {
    if (!checkPrivateReceiver(type, member, fail)) return undefined;
    return classDeclaration(symbols, member.privateDeclaration.ownerId)?.private.get(member.name);
  }
  const key = knownMemberName(member);
  const owner = classDeclaration(symbols, member.superOwnerId ?? type?.classIdentity?.id);
  const field = type?.initializing?.publicNames.includes(key) ?? type?.fields?.some(([name]) => name === key);
  if (!member.superOwnerId && field) return undefined;
  const start = member.superOwnerId ? owner?.factory.baseClass : owner?.factory;
  for (let current = start; current; current = current.baseClass) {
    const method = classDeclaration(symbols, current.classIdentity.id)?.public.get(key);
    if (method) return method;
  }
  if (member.superOwnerId) fail?.(member, `Base class has no instance method '${key}'`);
  return undefined;
}

export function installClasses(module, symbols, classes) {
  symbols.set(classRegistry, classes);
  const factories = new Map();
  const initializers = new Map();
  const constructorHelpers = [];
  for (const declaration of module.classes ?? []) {
    const { classIdentity, factory, fieldFunction, fieldInitializer, initializeInstance, methodFunctions } =
      lowerClass(declaration, module.fail);
    const statics = lowerClassStatics(declaration);
    factory.classMembers = statics.members;
    factory.privateClassMembers = statics.privateMembers;
    factory.runtimeClassMembers = statics.runtimeMembers;
    factory.staticNames = [...declaration.staticMethods.map(({ name }) => name),
      ...declaration.staticInitializers.filter(({ kind }) => kind === "field").map(({ key }) => key)];
    factory.constructorName = declaration.constructor?.name;
    symbols.set(declaration.staticReceiver, factory);
    factories.set(declaration, factory);
    initializers.set(declaration, statics.initializers);
    const instanceMethods = { factory, public: new Map(), private: new Map(), runtime: [] };
    for (const [member, fn] of methodFunctions) {
      if (member.runtimeName) {
        fn.runtimeClassName = member.keyBinding;
        instanceMethods.runtime.push(fn);
        continue;
      }
      const table = member.kind === "privateName" ? instanceMethods.private : instanceMethods.public;
      if (member.keyBinding) fn.computedKey = member.keyBinding;
      for (const name of classMemberNames(member)) table.set(name, fn);
    }
    classes.set(classIdentity.id, instanceMethods);
    module.functions.push(factory, fieldFunction, ...methodFunctions.map(([, fn]) => fn), ...statics.functions);
    constructorHelpers.push(fieldInitializer, initializeInstance);
  }
  module.functions.push(...constructorHelpers);
  module.initializers = module.initializers.flatMap((statement) => statement.kind === "classInitialization"
    ? initializers.get(statement.declaration) : [statement]);
  for (const edge of module.exports) {
    if (edge.classDeclaration) edge.fn = factories.get(edge.classDeclaration);
  }
}

export function bindClassStatics(module) {
  for (const fn of module.functions) {
    if (!fn.classMembers) continue;
    bindStaticFields(fn.classMembers);
    bindStaticFields(fn.privateClassMembers);
    fn.runtimeClassMembers = fn.runtimeClassMembers.map(bindStaticField);
  }
}

function bindStaticFields(members) {
  for (const [name, member] of members) {
    members.set(name, bindStaticField(member));
  }
}

function bindStaticField(member) {
  if (!member.binding) return member;
  member.binding.classStaticField = true;
  if (member.computedKey) member.binding.computedKey = member.computedKey;
  if (member.runtimeClassName) member.binding.runtimeClassName = member.runtimeClassName;
  return member.binding;
}
