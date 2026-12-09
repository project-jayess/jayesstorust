import { splitGeneratorControlValue } from "./generator-value-steps.js";
import { generatorStage } from "./generator-stage.js";

function switchBody(target, cases, fallback) {
  if (!cases.length) return fallback;
  return [{
    kind: "switch", discriminant: { ...target }, offset: cases[0].label.offset,
    cases: [...cases, { label: null, body: fallback }],
  }];
}

export function generatorCaseSelection(discriminant, cases, offset) {
  const target = { kind: "identifier", name: `#switch-${offset}`, offset };
  const save = { kind: "declaration", target, value: discriminant, offset, mutable: false };
  let fallback = cases.find(({ label }) => label === null).body;
  let consecutiveCases = [];

  // Group consecutive labels without yields. The default advances to the next test.
  for (let index = cases.length - 1; index >= 0; index--) {
    const { label, body } = cases[index];
    if (!label) continue;
    if (label.kind !== "directYield") {
      consecutiveCases.push(cases[index]);
      continue;
    }

    const remaining = switchBody(target, consecutiveCases.reverse(), fallback);
    const steps = splitGeneratorControlValue(label, [], (resumed) => generatorStage(
      switchBody(target, [{ label: resumed, body }], remaining), label.offset, { delegate: true },
    ));
    const value = { kind: "generator", steps, offset: label.offset };
    fallback = [{ kind: "return", value, offset: label.offset }];
    consecutiveCases = [];
  }
  return [save, ...switchBody(target, consecutiveCases.reverse(), fallback)];
}
