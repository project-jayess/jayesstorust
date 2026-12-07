export function hasNumericSignature(fn) {
  return fn.parameters?.every(({ pattern, rest, fallback }) => pattern.kind === "identifier" && !rest && fallback === null);
}

export function numericVariant(fn) {
  return fn.specialize(fn.parameters.map(() => "number"));
}
