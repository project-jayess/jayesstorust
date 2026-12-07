import { fixedSpreadFields } from "./fixed-spread-fields.js";
import { patternKeyChoices } from "../ast/pattern-key-choices.js";
import { joinTypes, recordType } from "./value-types.js";

function entryWrites(entry, read, fail) {
  if (entry.spread) {
    const source = read(entry.value);
    return fixedSpreadFields(source, true, entry.value, fail)
      ?.map(([key, type], slot) => ({ key, type, slot, optional: Boolean(source.sparse) }));
  }
  if (entry.key.subscript && read(entry.key.subscript) !== "string") {
    fail?.(entry.key, "Computed object keys require string values");
    return undefined;
  }
  const keys = patternKeyChoices(entry.key);
  if (!keys?.every((key) => typeof key === "string")) {
    fail?.(entry.key, "Computed object keys require a finite choice of string literals");
    return undefined;
  }
  const type = read(entry.value);
  return type === undefined ? undefined : keys.map((key) => ({ key, type }));
}

export function recordConstructionLayout(literal, read, fail) {
  const output = new Map();
  const steps = [];
  for (const entry of literal.entries) {
    const writes = entryWrites(entry, read, fail);
    if (!writes) return undefined;
    const selectKey = !entry.spread && writes.length > 1;
    steps.push({ writes, selectKey });
    for (const { key } of writes) {
      if (!output.has(key)) output.set(key, { index: output.size, types: [], guaranteed: false });
    }
  }

  // A write cannot reach the result if a later entry always replaces it.
  for (let index = steps.length - 1; index >= 0; index--) {
    const step = steps[index];
    step.writes = step.writes.filter(({ key, type, optional }) => {
      const field = output.get(key);
      if (field.guaranteed) return false;
      field.types.push(type);
      field.guaranteed = !step.selectKey && !optional;
      return true;
    });
  }
  const fields = [...output].map(([key, field]) => [key, joinTypes(field.types)]);
  const sparse = [...output.values()].some(({ guaranteed }) => !guaranteed);
  return { type: recordType(fields, sparse), steps, indices: new Map([...output].map(([key, { index }]) => [key, index])) };
}
