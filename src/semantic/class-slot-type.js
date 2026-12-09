import { classMemberNames, classPrivateFieldName } from "../ast/class-member-name.js";
import { runtimeFieldStorage } from "../ast/class-field-slots.js";

export function classSlotType(record, optionalFields, order) {
  return {
    ...record,
    classSlots: true,
    ...(optionalFields.length ? { optionalClassFields: [...optionalFields] } : {}),
    ...(order.some((entry) => typeof entry !== "string") ? { classFieldOrder: [...order] } : {}),
  };
}

export function declareClassField({ fields, privateFields, optionalFields, order }, key, owner, type) {
  if (key.kind === "privateName") {
    privateFields.set(classPrivateFieldName(owner, key.name), type);
  } else if (key.runtimeName) {
    const storage = { ...runtimeFieldStorage(owner, key.offset), keySource: key.keyBinding.binding?.keySource };
    privateFields.set(storage.nameSlot, "string");
    privateFields.set(storage.valueSlot, type);
    order.push(storage);
  } else {
    for (const name of classMemberNames(key)) {
      if (!fields.has(name)) order.push(name);
      fields.set(name, type);
    }
    optionalFields.push(...(key.computedNames ?? []));
  }
}
