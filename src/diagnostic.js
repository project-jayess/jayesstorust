export function syntaxError(source, filename, offset, message) {
  const lines = source.slice(0, offset).split(/\r\n|[\r\n\u2028\u2029]/u);
  return new SyntaxError(`${filename}:${lines.length}:${lines.at(-1).length + 1}: ${message}`);
}
