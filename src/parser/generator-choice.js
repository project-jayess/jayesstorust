import { generatorYieldStep } from "./generator-value-steps.js";

const returning = (value, offset) => ({ kind: "return", value, offset });
const closure = (body, offset) => ({ kind: "closure", parameters: [], body, offset });
const invoke = (receiver, offset) => ({ kind: "optionalCall", receiver, args: [], offset });

function branch({ suspension, resumed }, offset) {
  let items = { kind: "null", offset };
  if (suspension) {
    items = suspension.prepared ? suspension.value
      : { kind: "generator", steps: [generatorYieldStep(suspension)], offset };
  }
  const elements = [items, closure([returning(resumed, offset)], offset)];
  return closure([...(suspension?.before ?? []), returning({ kind: "array", elements, offset }, offset)], offset);
}

export function prepareGeneratorChoice(operator, test, branches, offset) {
  if (operator === "?:") {
    const [yes, no] = branches;
    return { kind: "generatorChoice", operator, test, yes: branch(yes, offset), no: branch(no, offset), offset };
  }
  const target = { kind: "identifier", name: `#yield-test-${offset}`, offset };
  const guard = { kind: "declaration", target, value: test, offset, mutable: false };
  if (operator === "?.[]" || operator === "?.()") {
    const [input] = branches;
    const receiver = { ...target };
    const resumed = operator === "?.[]"
      ? { kind: "optionalMember", receiver, member: { subscript: input.resumed, offset }, offset }
      : { kind: "optionalCall", receiver, args: input.resumed, offset };
    const yes = branch({ ...input, resumed }, offset);
    const no = branch({ resumed: { kind: "null", offset } }, offset);
    const choice = { kind: "generatorChoice", operator, test: { ...target }, yes, no, offset };
    return invoke(closure([guard, returning(choice, offset)], offset), offset);
  }
  const cached = branch({ resumed: { ...target } }, offset);
  const evaluated = branch(branches[0], offset);
  const [yes, no] = operator === "&&" ? [evaluated, cached] : [cached, evaluated];
  const choice = { kind: "generatorChoice", operator, test: { ...target }, yes, no, offset };
  return invoke(closure([guard, returning(choice, offset)], offset), offset);
}

export function preparedGeneratorField(plan, index) {
  const { offset } = plan;
  const subscript = { kind: "number", value: index, offset };
  return { kind: "member", object: { ...plan }, member: { subscript, offset }, offset };
}

export function resumeGeneratorChoice(plan) {
  return invoke(preparedGeneratorField(plan, 1), plan.offset);
}
