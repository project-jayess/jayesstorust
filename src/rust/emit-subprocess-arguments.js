export function emitSubprocessArguments(type) {
  if (type.kind === "array") {
    return type.fields.map((_, index) => `command.arg(&*args.borrow().${index});`).join(" ");
  }
  const args = type.kind === "vector" ? "args.borrow()" : "args";
  return `command.args(${args}.iter().map(|value| &**value));`;
}
