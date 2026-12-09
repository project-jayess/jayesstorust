// Preserve literal arguments and inline callback syntax for contextual call checking.
const deferred = new Set(["number", "string", "boolean", "null", "closure", "generatorCallArgument"]);

export function saveGeneratorBinding(source, save, callee = false) {
  const selection = {};
  const saved = save({ kind: "generatorBindingCapture", source, selection, callee, offset: source.offset });
  return { selection, saved };
}

export function saveCallTarget(callee, save) {
  if (callee.member?.subscript && callee.member.subscript.kind !== "string") {
    callee.member.subscript = save(callee.member.subscript);
    if (callee.runtimeSuper) return undefined;
  }
  return saveGeneratorBinding(callee, save, true);
}

export function saveCallArguments(args, save) {
  for (let index = args.length - 1; index >= 0; index--) {
    const source = args[index];
    if (source.kind === "null" && source.generatorResume) {
      if (source.saved) continue;
      const retainedInput = { read: false };
      args[index] = { ...source, retainedInput, saved: save({ ...source, readsInput: true, retainedInput }) };
      continue;
    }
    if (deferred.has(source.kind)) continue;
    if (source.kind === "identifier") {
      args[index] = { kind: "generatorCallArgument", source, ...saveGeneratorBinding(source, save), offset: source.offset };
    } else if (source.kind === "argumentSpread") {
      const copy = { kind: "spreadArray", offset: source.offset, entries: [{ spread: true, value: source.value }] };
      args[index] = { ...source, value: save(copy) };
    } else {
      args[index] = save(source);
    }
  }
}
