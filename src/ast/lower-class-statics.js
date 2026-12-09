import { classMemberNames } from "./class-member-name.js";

export function lowerClassStatics(declaration) {
  const members = new Map();
  const privateMembers = new Map();
  const runtimeMembers = [];
  const register = (key, value) => {
    if (key.runtimeName) {
      value.runtimeClassName = key.keyBinding;
      runtimeMembers.push(value);
      return;
    }
    const map = key.kind === "privateName" ? privateMembers : members;
    if (key.keyBinding) value.computedKey = key.keyBinding;
    for (const name of classMemberNames(key)) map.set(name, value);
  };
  const functions = declaration.staticMethods.map((method) => {
    const { offset } = method.name;
    const fn = { ...method, name: { kind: "identifier", name: `#static-method-${offset}`, offset }, classRole: "staticMethod" };
    register(method.name, fn);
    return fn;
  });
  const initializers = declaration.staticInitializers.map((entry) => {
    if (entry.kind === "block") return entry;
    const { key, value } = entry;
    const target = { kind: "identifier", name: `#static-field-${key.offset}`, offset: key.offset };
    register(key, target);
    return { kind: "declaration", target, mutable: true, value, offset: key.offset };
  });
  const keys = declaration.memberKeys.map(({ expression: value, binding }) => binding
    ? { kind: "declaration", target: binding, mutable: false,
      value: { kind: "classKeyValue", value, binding, offset: value.offset }, offset: binding.offset }
    : { kind: "expression", value, offset: value.offset });
  const validation = { kind: "classKeyValidation", classId: declaration.classIdentity.id, offset: declaration.name.offset };
  const validate = { kind: "expression", value: validation, offset: validation.offset };
  return { members, privateMembers, runtimeMembers, functions, initializers: [...keys, validate, ...initializers] };
}
