import { arrayType } from "./value-types.js";
import { fixedSpreadFields } from "./fixed-spread-fields.js";

export function spreadLiteralLayout(literal, read, fail) {
  const output = [];
  const groups = [];
  for (const [source, entry] of literal.entries.entries()) {
    const type = read(entry.value, entry.spread ? undefined : output.length);
    if (type === undefined) return undefined;
    let group;
    if (entry.spread) {
      const spreadFields = fixedSpreadFields(type, false, entry.value, fail);
      if (!spreadFields) return undefined;
      group = spreadFields.map(([, fieldType], slot) => ({ source, slot, type: fieldType }));
    } else {
      group = [{ source, type }];
    }
    groups.push(group);
    output.push(...group);
  }
  const type = arrayType(output.map(({ type }) => type));
  return { type, groups, output };
}
