import { generatorStage } from "./generator-stage.js";

export function generatorBoundary(offset, prefix, body) {
  const factory = generatorStage(body, offset);
  const value = { kind: "generatorBoundary", factory, offset };
  return generatorStage([...prefix, { kind: "return", value, offset }], offset, { delegate: true });
}
