export function patternKeyChoices(member, lookup) {
  if (!member.subscript) return [member.name];
  return member.choices ?? finiteChoices(member.subscript, lookup);
}

function finiteChoices(expression, lookup) {
  if (expression.kind === "identifier" && !expression.member) return lookup?.(expression.name);
  if (["number", "string", "boolean"].includes(expression.kind)) return [expression.value];
  if (expression.kind === "null") return [null];
  if (expression.kind === "conditional") {
    const yes = finiteChoices(expression.consequent, lookup);
    const no = finiteChoices(expression.alternate, lookup);
    return yes && no ? [...new Set([...yes, ...no])] : undefined;
  }
  if (expression.kind !== "binary") return undefined;
  const takeRight = takesRight[expression.operator];
  if (!takeRight) return undefined;
  const left = finiteChoices(expression.left, lookup);
  if (!left) return undefined;
  const choices = new Set();
  let right;
  for (const value of left) {
    if (!takeRight(value)) choices.add(value);
    else {
      right ??= finiteChoices(expression.right, lookup);
      if (!right) return undefined;
      for (const option of right) choices.add(option);
    }
  }
  return [...choices];
}

const takesRight = {
  "??": (value) => value === null,
  "||": (value) => !value,
  "&&": (value) => Boolean(value),
};

