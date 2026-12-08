export function generatorStage(body, offset, options = {}) {
  return { kind: "closure", generatorStage: true, parameters: [], offset, body, ...options };
}
