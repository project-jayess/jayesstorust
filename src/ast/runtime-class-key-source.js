export function immutableKeySource(expression) {
  if (expression?.kind !== "identifier" || expression.member) return undefined;
  const binding = expression.binding?.origin ?? expression.binding;
  return binding?.mutable ? undefined : binding?.staticPath;
}

export function selectedClassCandidates(candidates, member) {
  const source = immutableKeySource(member.subscript);
  if (!source) return candidates;
  const selected = candidates.find(({ keySource }) => keySource === source);
  return selected ? [selected] : candidates;
}
