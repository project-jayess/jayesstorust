const conditions = ["jayess", "import", "default"];

export function packageExportTargets(exports, key) {
  const { value, capture } = selectExport(exports, key);
  const targets = exportTargets(value);
  return capture === undefined ? targets : targets.map((target) => target.replaceAll("*", () => capture));
}

function selectExport(exports, key) {
  if (!isRecord(exports)) return { value: key === "." ? exports : undefined };
  if (Object.hasOwn(exports, key)) return { value: exports[key] };
  const subpaths = Object.keys(exports).filter((name) => name === "." || name.startsWith("./"));
  if (key === ".") return { value: subpaths.length ? undefined : exports };

  let best;
  for (const name of subpaths) {
    const [prefix, suffix, extra] = name.split("*");
    if (suffix === undefined || extra !== undefined || !key.startsWith(prefix) || !key.endsWith(suffix)) continue;
    if (key.length <= prefix.length + suffix.length) continue;
    if (best && (prefix.length < best.prefix || (prefix.length === best.prefix && suffix.length <= best.suffix))) continue;
    best = {
      prefix: prefix.length, suffix: suffix.length,
      value: exports[name], capture: key.slice(prefix.length, key.length - suffix.length),
    };
  }
  return best ?? {};
}

function exportTargets(value) {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(exportTargets);
  if (isRecord(value)) {
    for (const condition of conditions) {
      const targets = exportTargets(value[condition]);
      if (targets.length) return targets;
    }
  }
  return [];
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
