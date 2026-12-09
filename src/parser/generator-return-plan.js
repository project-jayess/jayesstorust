export function finishGeneratorStages(stages) {
  // Recursive parsing discovers earlier operands as it unwinds.
  return stages.map(({ before, offset, value, delegate, prepared }) =>
    ({ before: [...before].reverse(), offset, value, delegate, prepared }));
}

export function suspendedGeneratorValue(stages, resumed) {
  return stages.length
    ? { kind: "directYield", offset: stages[0].offset, stages, resumed }
    : resumed;
}

export function forwardGeneratorReturn(stages, resumed) {
  const terminal = stages.at(-1);
  if (!terminal || terminal.resumed !== resumed) return undefined;
  const { offset, delegateSource, returnChoice } = terminal;
  if (!delegateSource && !returnChoice) return undefined;
  const leading = finishGeneratorStages(stages.slice(0, -1));
  if (!returnChoice) return {
    kind: "delegatedReturn", source: suspendedGeneratorValue(leading, delegateSource), offset,
  };

  const condition = suspendedGeneratorValue(leading, returnChoice.test);
  const arms = returnChoice.branches.map((branch) =>
    branch.forwarded ?? suspendedGeneratorValue(branch.stages, branch.resumed));
  return { kind: "delegatedReturnChoice", condition, arms, offset };
}
