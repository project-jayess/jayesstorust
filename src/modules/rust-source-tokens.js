export function rustSourceTokens() {
  return /\/\*|\*\/|\/\/[^\r\n]*|(?:br|cr|r)(#*)"[^]*?"\1|(?:b|c)?"(?:[^"\\]|\\[^])*"|(?:b)?'(?:[^'\\\r\n]|\\[^])'|[A-Za-z_][A-Za-z_0-9]*|->|[^\s]/gu;
}

export function* rustRootTokens(source) {
  const tokens = rustSourceTokens();
  let depth = 0;
  for (let match; (match = tokens.exec(source));) {
    const [token] = match;
    if (token === "{" || token === "(" || token === "[") depth++;
    if (token === "}" || token === ")" || token === "]") depth--;
    if (depth === 0) yield match;
  }
}

export function withoutRustComments(source) {
  const tokens = rustSourceTokens();
  const delimiters = /\/\*|\*\//gu;
  const chunks = [];
  let cursor = 0;
  for (let match; (match = tokens.exec(source));) {
    if (match[0] === "/*") {
      delimiters.lastIndex = tokens.lastIndex;
      let depth = 1;
      while (depth) {
        const delimiter = delimiters.exec(source);
        if (!delimiter) break;
        depth += delimiter[0] === "/*" ? 1 : -1;
      }
      tokens.lastIndex = depth ? source.length : delimiters.lastIndex;
    } else if (!match[0].startsWith("//")) continue;
    chunks.push(source.slice(cursor, match.index));
    cursor = tokens.lastIndex;
    chunks.push(source.slice(match.index, cursor).replace(/[^\r\n]/gu, " "));
  }
  chunks.push(source.slice(cursor));
  return chunks.join("");
}
