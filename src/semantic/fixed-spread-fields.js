export function fixedSpreadFields(type, record, node, fail) {
  if (type === undefined) return undefined;
  if (type.kind === (record ? "record" : "array")) return type.fields;
  fail?.(node, record ? "Object spread requires a fixed object"
    : "Array spread requires a fixed array");
}
