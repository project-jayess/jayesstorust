import { prepareGeneratorChoice, preparedGeneratorField, resumeGeneratorChoice } from "./generator-choice.js";
import { finishGeneratorReturn, finishGeneratorStages, isTerminalGeneratorStage } from "./generator-return-plan.js";

export function generatorOperandPlan(cursor, readYield) {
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
      const stage = readYield();
      const placeholder = { kind: "null", offset: stage.offset };
      stages.push({ ...stage, before: [], placeholder });
      return placeholder;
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
      if (branch.some(isTerminalGeneratorStage)) {
        return { resumed: finishGeneratorReturn(branch, resumed, cursor.failAt, returnArm), terminal: true };
      }
      return { resumed, stages: finishGeneratorStages(branch) };
    },
    choose(operator, test, branches, offset) {
      if (branches.some(({ terminal }) => terminal)) {
        const placeholder = { kind: "null", offset };
        stages.push({ offset, before: [], placeholder, returnChoice: { test, branches } });
        return placeholder;
      }
      const stage = { offset, prepared: true, before: [] };
      const plan = save(stage, prepareGeneratorChoice(operator, test, branches, offset));
      stage.value = preparedGeneratorField(plan, 0);
      stages.push(stage);
      return resumeGeneratorChoice(plan);
    },
    finish(resumed) {
      return finishGeneratorReturn(stages, resumed, cursor.failAt);
    },
  };
}
