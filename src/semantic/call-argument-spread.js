export const hasCallSpread = (args) => args.some(({ kind }) => kind === "argumentSpread");
export const hasRuntimeSpread = (args) => args.some(({ minimumCount }) => minimumCount !== undefined);

export function expandCallArguments(args, read, fail, allowRuntime = false) {
  const flattened = [];
  for (const argument of args) {
    if (argument.kind !== "argumentSpread") {
      flattened.push(argument);
      continue;
    }
    const type = read(argument.value);
    if (allowRuntime && ["vector", "sequence"].includes(type?.kind)) {
      flattened.push({
        kind: "spreadSlot", type: type.element, minimumCount: type.restMinimum ?? 0, offset: argument.offset,
      });
      continue;
    }
    if (type?.kind !== "array") {
      fail?.(argument, "Call spread requires a fixed array");
      return undefined;
    }
    for (const [, field] of type.fields) {
      flattened.push({ kind: "spreadSlot", type: field, offset: argument.offset });
    }
  }
  return flattened;
}

export function prepareCallArguments(call, read, fail) {
  if (!hasCallSpread(call.args)) return;
  call.spreadArguments = call.args;
  call.args = expandCallArguments(call.args, read, fail, true);
}
