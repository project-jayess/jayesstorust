export function patternKeyChoices(member) {
  if (!member.subscript) return [member.name];
  return member.choices ?? finiteChoices(member.subscript);
}

function finiteChoices(expression) {
  if (["number", "string", "boolean"].includes(expression.kind)) return [expression.value];
  if (expression.kind === "null") return [null];
  if (expression.kind === "conditional") {
    const yes = finiteChoices(expression.consequent);
    const no = finiteChoices(expression.alternate);
    return yes && no ? [...new Set([...yes, ...no])] : undefined;
  }
  if (expression.kind !== "binary") return undefined;
  const takeRight = takesRight[expression.operator];
  if (!takeRight) return undefined;
  const left = finiteChoices(expression.left);
  if (!left) return undefined;
  const choices = new Set();
  let right;
  for (const value of left) {
    if (!takeRight(value)) choices.add(value);
    else {
      right ??= finiteChoices(expression.right);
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

