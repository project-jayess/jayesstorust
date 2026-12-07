export function breakLabel(statement) {
  return `'jayess_break_${statement.offset}`;
}

export function continueLabel(statement) {
  return ["while", "forEach"].includes(statement.kind) ? breakLabel(statement) : `'jayess_step_${statement.offset}`;
}
