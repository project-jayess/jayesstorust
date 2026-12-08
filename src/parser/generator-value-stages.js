import { generatorYieldStep } from "./generator-value-steps.js";
import { generatorStage } from "./generator-stage.js";

const returning = (value, offset) => ({ kind: "return", value, offset });
const pair = (items, resume, offset) => ({ kind: "array", elements: [items, resume], offset });

export function prepareGeneratorStages({ stages = [], resumed }, offset) {
  let resume = generatorStage([returning(resumed, offset)], offset);
  if (!stages.length) {
    return generatorStage([returning(pair({ kind: "null", offset }, resume, offset), offset)], offset);
  }

  for (let index = stages.length - 1; index >= 0; index--) {
    const stage = stages[index];
    const items = stage.prepared ? stage.value
      : { kind: "generator", steps: [generatorYieldStep(stage)], offset: stage.offset };
    const prepared = index === stages.length - 1 ? pair(items, resume, stage.offset)
      : { kind: "generatorValueChain", items, prepare: resume, offset: stage.offset };
    resume = generatorStage([...stage.before, returning(prepared, stage.offset)], stage.offset);
  }
  return resume;
}
