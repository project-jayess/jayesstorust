import { syntaxError } from "../diagnostic.js";

export function assemblePartialSource(input, local, contributions) {
  const errorAt = (offset, message) => syntaxError(input.source, input.filename, offset, message);
  if (!local.length) return { source: input.source, errorAt };

  const chunks = [];
  const locations = [];
  const classes = new Map();
  for (const part of local) {
    if (!classes.has(part.name)) classes.set(part.name, []);
    classes.get(part.name).push(part);
  }
  let size = 0;
  let start = 0;
  function append(value) {
    chunks.push(value);
    size += value.length;
  }
  function copy(origin, from, to) {
    if (from === to) return;
    locations.push({ origin, from, start: size, end: size + to - from });
    append(origin.source.slice(from, to));
  }
  for (const head of local) {
    copy(input, start, head.start);
    start = head.end;
    const group = classes.get(head.name);
    if (head !== group[0]) continue;
    const parts = [...group, ...contributions(head)];
    const base = parts.find((part) => part.base);
    for (const part of parts) {
      if (part.base && part.base !== base.base) {
        throw syntaxError(part.input.source, part.input.filename, part.header,
          `Conflicting base classes for partial class '${head.name}'`);
      }
    }
    const exports = [...new Set(group.map((part) => part.exported).filter(Boolean))];
    copy(head.input, head.classStart, head.header);
    if (base) {
      append(" ");
      copy(base.input, base.header, base.bodyStart - 1);
    }
    append("{\n");
    for (const part of parts) {
      copy(part.input, part.bodyStart, part.bodyEnd);
      append("\n");
    }
    copy(head.input, head.bodyEnd, head.bodyEnd + 1);
    for (const name of exports) append(`\nexport { ${head.name}${name === "default" ? " as default" : ""} };`);
    append("\n");
  }
  copy(input, start, input.source.length);
  return {
    source: chunks.join(""),
    errorAt(offset, message) {
      const location = locations.findLast((item) => item.start <= offset);
      if (!location) return errorAt(local[0].start, message);
      const { origin, from, start, end } = location;
      return syntaxError(origin.source, origin.filename, from + Math.min(offset, end) - start, message);
    },
  };
}
