const identifier = /^(?:r#)?[A-Za-z_]\w*$/u;

export function rustRootUseTree(text, { includeStandard = false } = {}) {
  const end = text.indexOf(";");
  if (end < 0) return [];
  const tokens = text.slice(0, end).match(/r#[A-Za-z_]\w*|[A-Za-z_]\w*|::|[^\s]/gu) ?? [];
  const start = tokens[0] === "::" ? 1 : 0;
  const anchor = tokens[start];
  const standard = includeStandard && ["std", "core", "alloc"].includes(anchor);
  const scoped = start === 0 && ["crate", "self", "super"].includes(anchor);
  if ((!standard && !scoped) || tokens[start + 1] !== "::") return [];

  let cursor = start + 2;
  const entries = [];
  const consume = (value) => {
    if (tokens[cursor] !== value) return false;
    cursor++;
    return true;
  };
  const name = () => {
    const token = tokens[cursor];
    if (!token || !identifier.test(token)) return undefined;
    cursor++;
    return token.replace(/^r#/u, "");
  };
  let parents = Number(anchor === "super");
  while (parents && tokens[cursor] === "super" && tokens[cursor + 1] === "::") {
    parents++;
    cursor += 2;
  }
  const origin = { absolute: anchor === "crate", parents, standard, externRoot: start === 1 };

  function walk(prefix, depth) {
    if (depth >= 64) return false;
    if (consume("{")) {
      while (!consume("}")) {
        if (!walk(prefix, depth + 1)) return false;
        if (!consume(",")) return consume("}");
      }
      return true;
    }
    if (consume("*")) {
      entries.push({ path: prefix, glob: true, ...origin });
      return true;
    }
    const part = name();
    if (!part) return false;
    const path = part === "self" ? prefix : [...prefix, part];
    if (consume("::")) return walk(path, depth + 1);
    const alias = consume("as") ? name() : path.at(-1);
    if (!alias || !path.length) return false;
    if (alias !== "_") entries.push({ path, alias, ...origin });
    return true;
  }

  return walk(standard ? [anchor] : [], 0) && cursor === tokens.length ? entries : [];
}
