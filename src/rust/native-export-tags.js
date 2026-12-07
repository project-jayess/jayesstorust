const scalarTags = new Map([
  ["null", "Null"], ["boolean", "Boolean"], ["number", "Number"], ["string", "String"], ["bytes", "Bytes"],
]);

export function nativeTag(name, index, label) {
  const suffix = scalarTags.get(label) ?? `Variant_${index}`;
  return { name: `${name}_Tag_${suffix}`, index, label };
}

export function emitNativeTags(name, tags) {
  if (!tags) return "";
  const members = tags.map(({ name, index, label }) =>
    `    ${name} = ${index}, /* ${label.replace(/\*\/|[\r\n]/gu, " ")} */`);
  return `enum ${name}_Tags {\n${members.join("\n")}\n};\n`;
}
