export function selectFunctions({ entry, ordered }) {
  const expand = (symbols) => [...symbols].flatMap((symbol) => symbol.variants ?? [symbol]);
  const pending = [...expand(entry.functions), ...expand(entry.exportsByName.values())];
  for (const module of ordered) {
    if (module.initializer) pending.push(module.initializer);
    for (const edge of [...module.imports, ...module.exports]) {
      if (edge.target?.functions && (edge.whole || module.exports.includes(edge))) {
        pending.push(...expand(edge.target.functions), ...expand(edge.target.exportsByName.values()));
      }
    }
  }
  const reachable = new Set();
  while (pending.length) {
    const fn = pending.pop();
    if (fn.analysisOnly || reachable.has(fn)) continue;
    reachable.add(fn);
    if (fn.calls) for (const callee of fn.calls) pending.push(callee);
  }
  return reachable;
}
