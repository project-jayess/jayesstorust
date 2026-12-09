import { classMemberNames } from "./class-member-name.js";
import { runtimeFieldStorage } from "./class-field-slots.js";

export function instanceFieldLocal({ kind, name, offset }) {
  const prefix = kind === "privateName" ? "#private-instance-field-" : "#instance-field-";
  return { kind: "identifier", name: prefix + name, offset };
}

export function lowerClassFields(fields, classIdentity, offset) {
  const declarations = fields.map(({ key, value }) => ({
    kind: "declaration", target: instanceFieldLocal(key), mutable: false, value, offset: key.offset,
  }));
  const slots = fields.flatMap(({ key }, index) => {
    const value = { ...declarations[index].target };
    if (key.runtimeName) {
      const { valueSlot } = runtimeFieldStorage(classIdentity.id, key.offset);
      return [{ key: { kind: "privateName", name: valueSlot, offset: key.offset }, value }];
    }
    return classMemberNames(key).map((name) => ({ key: { kind: key.kind, offset: key.offset, name }, value: { ...value } }));
  });
  const record = {
    kind: "record", classIdentity, offset,
    fields: slots.filter(({ key }) => key.kind !== "privateName"),
    privateFields: slots.filter(({ key }) => key.kind === "privateName"),
  };
  const body = fields.flatMap(({ before }, index) => before ? [before, declarations[index]] : [declarations[index]]);
  return [...body, { kind: "return", value: record, offset }];
}
