import { syntaxError } from "../diagnostic.js";
import { tokenize } from "../lexer.js";

export function createCursor(source, filename,
  failAt = (offset, message) => { throw syntaxError(source, filename, offset, message); }) {
  let tokens = tokenize(source, filename, 0, [], failAt);
  let current = tokens.next().value;
  const future = [];
  let position = 0;

  function peek(distance) {
    if (distance === 0 || current.kind === "end") return current;
    const index = position + distance - 1;
    while (future.length <= index) {
      if (future.at(-1)?.kind === "end") return future.at(-1);
      future.push(tokens.next().value);
    }
    return future[index];
  }

  function advance() {
    const previous = current;
    if (current.kind !== "end") {
      current = peek(1);
      position++;
      if (position === future.length) {
        future.length = 0;
        position = 0;
      }
    }
    return previous;
  }

  function fail(message) {
    failAt(current.offset, message);
  }

  function seek(offset, templateContext) {
    tokens = tokenize(source, filename, offset, templateContext, failAt);
    current = tokens.next().value;
    future.length = 0;
    position = 0;
  }

  function consume(text) {
    if (current.text !== text) return false;
    advance();
    return true;
  }

  function expect(text, message = `Expected '${text}'`) {
    if (!consume(text)) fail(message);
  }

  function identifier() {
    if (current.kind !== "identifier") fail("Expected an identifier");
    const { text: name, offset } = advance();
    return { kind: "identifier", name, offset };
  }

  function propertyName() {
    if (!/^[A-Za-z_$][\w$]*$/u.test(current.text)) fail("Expected a property name");
    const { text: name, offset } = advance();
    return { kind: "identifier", name, offset };
  }

  function list(end, readItem) {
    const items = [];
    while (!consume(end)) {
      items.push(readItem(items.length, items));
      if (!consume(",")) {
        expect(end);
        break;
      }
    }
    return items;
  }

  function lineBreakBetween(start, end) {
    return /[\r\n\u2028\u2029]/u.test(source.slice(start.offset + start.text.length, end.offset));
  }

  return { get current() { return current; }, source, seek, failAt,
    advance, peek, lineBreakBetween, fail, consume, expect, identifier, propertyName, list };
}
