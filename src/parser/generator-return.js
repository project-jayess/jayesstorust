import { generatorBranchSteps } from "./generator-branch.js";
import { splitGeneratorControlValue, suspendGeneratorStatement } from "./generator-value-steps.js";
import { generatorStage } from "./generator-stage.js";

export function generatorReturnSteps(value, prefix, offset = value.offset) {
  if (value.kind === "delegatedReturn") {
    return splitGeneratorControlValue(value.source, prefix, (source, leading) => generatorStage(
      [...leading, { kind: "return", value: source, offset: value.offset }], offset,
      { delegate: true, delegateReturn: true },
    ));
  }
  if (value.kind === "delegatedReturnChoice") {
    const [consequent, alternate] = value.arms.map((arm) => [{
      kind: "return", offset: arm.offset,
      value: { kind: "generator", steps: generatorReturnSteps(arm, []), offset: arm.offset },
    }]);
    return generatorBranchSteps(value.condition, consequent, alternate, offset, prefix, true);
  }
  return suspendGeneratorStatement({ kind: "generatorReturn", value, offset }, prefix, { completion: true });
}
