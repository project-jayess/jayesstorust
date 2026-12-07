import { parseTemplateText } from "./string-literal.js";

export const startsTemplate = ({ kind }) => kind === "templateLiteral" || kind === "templateHead";
const continuation = ({ kind }) => kind === "templateMiddle" || kind === "templateTail";

export function parseTemplateLiteral(cursor, expression, readAfter) {
  const { offset } = cursor.current;
  const parts = [];
  while (true) {
    const segment = cursor.advance();
    const fail = (message) => cursor.failAt(segment.offset, message);
    parts.push(parseTemplateText(segment.contents, fail));
    if (segment.kind === "templateLiteral" || segment.kind === "templateTail") break;
    if (continuation(cursor.current)) cursor.fail("Template interpolation requires an expression");
    const read = () => expression(cursor);
    const saveInterpolations = (save) => {
      for (let index = parts.length - 2; index > 0; index -= 2) parts[index] = save(parts[index]);
    };
    parts.push(readAfter ? readAfter(read, saveInterpolations) : read());
    if (!continuation(cursor.current)) cursor.fail("Expected '}' after template interpolation");
  }
  return { kind: "template", offset, parts };
}
