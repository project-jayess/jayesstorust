import { syntaxError } from "./diagnostic.js";
import { readTemplateSegment } from "./lexer-template.js";

const keywords = new Set(
  ("await break case catch class const continue debugger default delete do else export extends " +
    "false finally for function if import in instanceof let new null return super switch " +
    "this throw true try typeof var void while with yield").split(" "),
);

export function* tokenize(source, filename, offset = 0, templateContext = []) {
  // Each suspended text segment records its interpolation's nested brace depth.
  const braces = [...templateContext];
  const fail = (at, message) => { throw syntaxError(source, filename, at, message); };
  const trivia = /(?:\s+|\/\/[^\r\n\u2028\u2029]*|\/\*[\s\S]*?\*\/)+/y;
  const token = /(?<number>(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?)|(?<word>[A-Za-z_$][\w$]*)|(?<privateName>#[A-Za-z_$][\w$]*)|(?<string>"(?:[^"\\\r\n]|\\[^\r\n])*"|'(?:[^'\\\r\n]|\\[^\r\n])*')|\.\.\.|===|!==|==|!=|<=|>=|=>|&&|\|\||\?\?|\?\.(?!\d)|\+\+|--|\*\*|[\[\]().,{}=?:;<>!+*/%-]/y;

  while (offset < source.length) {
    trivia.lastIndex = offset;
    if (trivia.test(source)) {
      offset = trivia.lastIndex;
      continue;
    }
    if (source.startsWith("/*", offset)) {
      throw syntaxError(source, filename, offset, "Unterminated block comment");
    }
    const continuation = source[offset] === "}" && braces.at(-1) === 0;
    if (source[offset] === "`" || continuation) {
      const segment = readTemplateSegment(source, offset, continuation, fail);
      if (continuation) braces.pop();
      if (segment.kind === "templateHead" || segment.kind === "templateMiddle") braces.push(0);
      yield segment;
      offset = segment.end;
      continue;
    }
    token.lastIndex = offset;
    const match = token.exec(source);
    if (!match) {
      throw syntaxError(source, filename, offset, `Unexpected character ${JSON.stringify(source[offset])}`);
    }
    const [value] = match;
    let kind = "token";
    if (match.groups.number !== undefined) kind = "number";
    if (match.groups.string !== undefined) kind = "string";
    if (match.groups.word !== undefined && !keywords.has(value)) kind = "identifier";
    if (match.groups.privateName !== undefined) kind = "privateName";
    const item = { kind, text: value, offset };
    if (value === "<" && braces.length) item.templateContext = [...braces];
    if (braces.length && (value === "{" || value === "}")) {
      braces[braces.length - 1] += value === "{" ? 1 : -1;
    }
    yield item;
    offset = token.lastIndex;
  }
  if (braces.length) fail(offset, "Unterminated template interpolation");
  yield { kind: "end", text: "", offset };
}

