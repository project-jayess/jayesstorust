export function generatorBoundary(offset, prefix, body) {
  const factory = { kind: "closure", parameters: [], offset, body };
  const value = { kind: "generatorBoundary", factory, offset };
  return { kind: "closure", parameters: [], offset, delegate: true, body: [...prefix, { kind: "return", value, offset }] };
}
