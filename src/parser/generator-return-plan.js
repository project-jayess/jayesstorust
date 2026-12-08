export const isTerminalGeneratorStage = (stage) => stage.delegate || stage.returnChoice !== undefined;

export function finishGeneratorStages(stages) {
  // Recursive parsing discovers earlier operands as it unwinds.
  return stages.map(({ before, placeholder, ...stage }) => ({ ...stage, before: before.reverse() }));
}

function suspendedValue(stages, resumed) {
  return stages.length
    ? { kind: "directYield", offset: stages[0].offset, stages, resumed }
    : resumed;
}

export function finishGeneratorReturn(stages, resumed, fail, canReturn = true) {
  const terminal = stages.find(isTerminalGeneratorStage);
  if (!terminal) return suspendedValue(finishGeneratorStages(stages), resumed);
  if (!canReturn || terminal !== stages.at(-1) || resumed !== terminal.placeholder) {
    fail(terminal.offset, "A delegated yield must be the entire return value or a conditional return arm");
  }
  const { offset, value, returnChoice } = terminal;
  const leading = finishGeneratorStages(stages.slice(0, -1));
  if (!returnChoice) return { kind: "delegatedReturn", source: suspendedValue(leading, value), offset };

  const condition = suspendedValue(leading, returnChoice.test);
  const arms = returnChoice.branches.map((branch) => branch.terminal
    ? branch.resumed : suspendedValue(branch.stages, branch.resumed));
  return { kind: "delegatedReturnChoice", condition, arms, offset };
}
