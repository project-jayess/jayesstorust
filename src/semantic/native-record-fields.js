export function nativeRecordFields(source, target) {
  if (source?.kind !== "record" || source.sparse || target.sparse || source.fields.length !== target.fields.length) return undefined;
  const columns = new Map(source.fields.map(([name, type], index) => [name, { type, index }]));
  const fields = target.fields.map(([name, type]) => {
    const input = columns.get(name);
    return input && { ...input, expected: type };
  });
  return fields.includes(undefined) ? undefined : fields;
}
