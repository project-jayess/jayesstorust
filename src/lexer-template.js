export function readTemplateSegment(source, offset, continuation, fail) {
  for (let at = offset + 1; at < source.length; at++) {
    if (source[at] === "\\") {
      at++;
      continue;
    }
    const tail = source[at] === "`";
    if (tail || source.startsWith("${", at)) {
      const end = at + (tail ? 1 : 2);
      const kind = tail ? (continuation ? "templateTail" : "templateLiteral")
        : continuation ? "templateMiddle" : "templateHead";
      return { kind, offset, end, text: source.slice(offset, end), contents: source.slice(offset + 1, at) };
    }
  }
  fail(offset, "Unterminated template literal");
}
