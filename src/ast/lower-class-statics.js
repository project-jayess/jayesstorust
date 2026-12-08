export function lowerClassStatics(declaration) {
  const members = new Map();
  const functions = declaration.staticMethods.map((method) => {
    const { offset, name } = method.name;
    const fn = { ...method, name: { ...method.name, name: `#static-method-${offset}` }, classRole: "staticMethod" };
    members.set(name, fn);
    return fn;
  });
  const initializers = declaration.staticInitializers.map((entry) => {
    if (entry.kind === "block") return entry;
    const { key, value } = entry;
    const target = { ...key, name: `#static-field-${key.offset}` };
    members.set(key.name, target);
    return { kind: "declaration", target, mutable: true, value, offset: key.offset };
  });
  return { members, functions, initializers };
}
