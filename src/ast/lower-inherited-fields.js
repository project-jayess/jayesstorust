import { rewriteFieldReferences } from "./class-field-references.js";
import { runtimeFieldStorage } from "./class-field-slots.js";

const identifier = (name, offset) => ({ kind: "identifier", name, offset });
const parameter = (pattern) => ({ pattern, fallback: null, rest: false, receiver: true });

export const inheritedFieldsParameter = (offset) => parameter(identifier(`#inherited-fields-${offset}`, offset));

export function withInheritedFieldReads(fields, receiver) {
  const initialized = new Set();
  const inherited = (member) => member.kind !== "privateName" && !initialized.has(member.name);
  return fields.map((field) => {
    const value = replaceReads(field.value, receiver, inherited);
    if (field.key.kind !== "privateName") initialized.add(field.key.name);
    return { ...field, value };
  });
}

export function lowerFieldInitializer(declaration, receiver, methodCalls) {
  const { fields, classIdentity, name: { offset } } = declaration;
  const body = fields.map(({ key, value }) => ({
    kind: "expression",
    value: {
      kind: "classFieldInitialization", receiver: { ...receiver },
      member: key.kind === "privateName"
        ? { ...key, privateDeclaration: { ownerId: classIdentity.id, kind: "field", classSide: false } }
        : { ...key },
      ...(key.keyBinding && { computedKey: { ...key.keyBinding } }),
      ...(key.runtimeName && { runtimeField: runtimeFieldStorage(classIdentity.id, key.offset) }),
      value: replaceReads(value, receiver, () => true, methodCalls), offset: key.offset,
    },
    offset: key.offset,
  }));
  return {
    name: identifier(`#initialize-fields-${offset}`, offset), classRole: "initializeFields",
    parameters: [parameter({ ...receiver })], body,
  };
}

function replaceReads(node, receiver, matches, methodCalls) {
  return rewriteFieldReferences(node, {
    call(call, member) {
      if (!matches(member)) return;
      return {
        ...call, callee: { ...receiver, member: { ...member } },
        initializerMethodCall: methodCalls?.has(call.offset) ?? call.initializerMethodCall,
      };
    },
    read(field, member) {
      if (!matches(member)) return;
      return { kind: "member", object: { ...receiver }, member: { ...member, initializerFieldRead: true }, offset: field.offset };
    },
  });
}
