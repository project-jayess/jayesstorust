import { prepareGeneratorChoice, preparedGeneratorField, resumeGeneratorChoice } from "./generator-choice.js";
import { forwardGeneratorReturn, finishGeneratorStages, suspendedGeneratorValue } from "./generator-return-plan.js";

export function generatorOperandPlan(cursor, readYield, forwardReturn) {
  const stages = [];
  let nextBinding = 0;

  function save(stage, value) {
    const { offset } = value;
    const target = { kind: "identifier", name: `#yield-${stage.offset}-${nextBinding++}`, offset };
    stage.before.push({ kind: "declaration", target, value, offset, mutable: false });
    return { ...target };
  }

  return {
    readAtom() {
      if (cursor.current.text !== "yield") return undefined;
      const stage = { ...readYield(), before: [] };
      const { offset } = stage;
      if (stage.delegate) {
        stage.delegateSource = stage.value;
        stage.value = save(stage, stage.value);
        stage.resumed = { kind: "generatorDelegatedValue", source: { ...stage.value }, offset };
      } else {
        stage.resumed = { kind: "null", generatorResume: true, offset };
      }
      stages.push(stage);
      return stage.resumed;
    },
    readAfter(read, preserve) {
      const start = stages.length;
      const value = read();
      const first = stages[start];
      if (first) preserve((operand) => save(first, operand));
      return value;
    },
    readBranch(read, returnArm = false) {
      const start = stages.length;
      const resumed = read();
      const branch = stages.splice(start);
      const forwarded = forwardReturn && returnArm ? forwardGeneratorReturn(branch, resumed) : undefined;
      return { resumed, stages: finishGeneratorStages(branch), forwarded };
    },
    choose(operator, test, branches, offset) {
      const stage = { offset, prepared: true, before: [] };
      const plan = save(stage, prepareGeneratorChoice(operator, test, branches, offset));
      stage.value = preparedGeneratorField(plan, 0);
      stage.resumed = resumeGeneratorChoice(plan);
      if (branches.some(({ forwarded }) => forwarded)) stage.returnChoice = { test, branches };
      stages.push(stage);
      return stage.resumed;
    },
    finish(resumed) {
      return (forwardReturn && forwardGeneratorReturn(stages, resumed))
        || suspendedGeneratorValue(finishGeneratorStages(stages), resumed);
    },
  };
}
