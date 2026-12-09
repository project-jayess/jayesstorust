export function runtimeFieldStorage(owner, offset) {
  return { nameSlot: `@class-name:${owner}:${offset}`, valueSlot: `@class-value:${owner}:${offset}` };
}

export function hasRuntimeFields(type) {
  return Boolean(type?.classFieldOrder);
}

export function publicFieldSlots(type) {
  const declared = type.fields.map(([name, type], index) => ({ name, type, index }));
  if (!type.classFieldOrder) return declared;
  const fields = new Map(declared.map((field) => [field.name, field]));
  const typeFieldCount = type.fields.length;
  const hidden = new Map(type.privateFields.map(([name, type], index) => [name, { type, index: typeFieldCount + index }]));
  return type.classFieldOrder.map((entry) => typeof entry === "string" ? fields.get(entry) : {
    ...hidden.get(entry.valueSlot), keyIndex: hidden.get(entry.nameSlot).index, keySource: entry.keySource,
  });
}
