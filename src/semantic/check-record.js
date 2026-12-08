import { recordType } from "./value-types.js";

export function checkRecord(expression, check, fail) {
  function readFields(slots) {
    const fields = new Map();
    for (const { key, value } of slots) {
      if (fields.has(key.name)) fail(key, `Duplicate object field '${key.name}'`);
      fields.set(key.name, check(value));
    }
    return fields;
  }
  const fields = readFields(expression.fields);
  const privateFields = expression.privateFields?.length ? readFields(expression.privateFields) : undefined;
  return recordType(fields, false, expression.classIdentity, privateFields);
}
