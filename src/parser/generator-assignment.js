const literal = new Set(["string", "number", "boolean", "null"]);

export function saveAssignmentTarget(target, suspension) {
  if (target.kind !== "member") return target;
  const declarations = [];
  function save(value, role) {
    const { offset } = value;
    const target = { kind: "identifier", name: `#assignment-${suspension.offset}-${role}`, offset };
    declarations.push({ kind: "declaration", target, value, offset, mutable: false });
    return { ...target };
  }
  const object = save(target.object, "receiver");
  const member = { ...target.member };
  // Literal keys keep the usual fixed-slot checks after resumption.
  if (member.subscript && !literal.has(member.subscript.kind)) member.subscript = save(member.subscript, "key");
  suspension.before = [...declarations, ...suspension.before];
  return { ...target, object, member };
}
