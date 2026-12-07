export function fixedAssignmentSlots(target, source) {
  const slots = new Map(target.fields.map(([key, type], index) => [key, { index, type }]));
  return source.fields.map(([key, type], sourceIndex) => ({
    key, sourceIndex, sourceType: type, target: slots.get(key),
  }));
}
