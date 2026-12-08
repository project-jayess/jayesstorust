export function instanceFieldLocal({ name, offset }) {
  return { kind: "identifier", name: `#instance-field-${name}`, offset };
}

export function lowerClassFields(fields, classIdentity, offset) {
  const declarations = fields.map(({ key, value }) => ({
    kind: "declaration", target: instanceFieldLocal(key), mutable: false, value, offset: key.offset,
  }));
  const slots = fields.map(({ key }, index) => ({ key, value: { ...declarations[index].target } }));
  const record = {
    kind: "record", classIdentity, offset,
    fields: slots.filter(({ key }) => key.kind !== "privateName"),
    privateFields: slots.filter(({ key }) => key.kind === "privateName"),
  };
  return [...declarations, { kind: "return", value: record, offset }];
}
