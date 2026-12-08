// Preserve literal arguments and inline callback syntax for contextual call checking.
const deferred = new Set(["number", "string", "boolean", "null", "closure", "generatorCallArgument"]);

function saveName(source, save, callee = false) {
  const selection = {};
  const saved = save({ kind: "generatorCallCapture", source, selection, callee, offset: source.offset });
  return { selection, saved };
}

export function saveCallTarget(callee, save) {
  return saveName(callee, save, true);
}

export function saveCallArguments(args, save) {
  for (let index = args.length - 1; index >= 0; index--) {
    const source = args[index];
    if (deferred.has(source.kind)) continue;
    if (source.kind === "identifier") {
      args[index] = { kind: "generatorCallArgument", source, ...saveName(source, save), offset: source.offset };
    } else if (source.kind === "argumentSpread") {
      const copy = { kind: "spreadArray", offset: source.offset, entries: [{ spread: true, value: source.value }] };
      args[index] = { ...source, value: save(copy) };
    } else {
      args[index] = save(source);
    }
  }
}
