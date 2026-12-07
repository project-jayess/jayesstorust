export function* bindingTargets(pattern, path = []) {
  if (pattern.kind === "identifier") {
    yield { target: pattern, path };
    return;
  }
  for (const { member, target } of pattern.entries) {
    yield* bindingTargets(target, [...path, member]);
  }
}

export function declarationTargets(statement) {
  if (statement.kind === "declaration") return [statement.target];
  if (statement.kind === "destructure") return [...bindingTargets(statement.target)].map(({ target }) => target);
  return [];
}
