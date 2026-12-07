import { saveMarkupOperands } from "./generator-markup-operands.js";

export function parseSceneMarkup(cursor, parseExpression, generator) {
  const { source, failAt } = cursor;
  const { offset, templateContext } = cursor.current;
  let at = offset;
  const parts = [];
  let literal = "";
  const starts = (value) => source.startsWith(value, at);
  const skip = () => { while (/\s/u.test(source[at] ?? "")) at++; };
  const fail = (message) => failAt(at, message);
  function name() {
    const pattern = /[A-Za-z_][A-Za-z0-9_.-]*/y;
    pattern.lastIndex = at;
    const match = pattern.exec(source);
    if (!match) fail("Expected a markup name");
    at = pattern.lastIndex;
    return match[0];
  }
  function append(expression, context) {
    if (literal) parts.push(literal);
    literal = "";
    parts.push({ expression, context });
  }
  function interpolation(component) {
    cursor.seek(at + 1);
    const read = () => parseExpression(cursor);
    const expression = generator
      ? generator.readAfter(read, (save) => saveMarkupOperands(parts, component, save))
      : read();
    if (cursor.current.text !== "}") cursor.fail("Expected '}' after markup expression");
    at = cursor.current.offset + 1;
    return expression;
  }
  function element() {
    const tagOffset = at;
    at++;
    const tag = name();
    const component = /^[A-Z]/u.test(tag);
    if (component && !/^[A-Za-z_]\w*$/u.test(tag)) fail("Expected a component function name");
    if (!component) literal += `<${tag}`;
    const attributes = new Set();
    const fields = [];
    const call = component ? componentCall(tag, fields, tagOffset) : undefined;
    while (true) {
      const before = at;
      skip();
      if (starts("/>")) {
        at += 2;
        if (call) append(call, "component");
        else literal += "/>";
        return;
      }
      if (starts(">")) {
        if (component) fail("Component tags must be self-closing");
        break;
      }
      if (before === at) fail("Expected whitespace before a markup attribute");
      const keyOffset = at;
      const key = name();
      if (attributes.has(key)) fail(`Duplicate markup attribute '${key}'`);
      attributes.add(key);
      skip();
      if (!starts("=")) fail("Expected '=' after markup attribute");
      at++;
      skip();
      if (!component) literal += ` ${key}="`;
      const quote = source[at];
      let value;
      if (starts("{")) value = interpolation(call);
      else if (quote === '"' || quote === "'") {
        const end = source.indexOf(quote, at + 1);
        if (end < 0) fail("Unterminated markup attribute");
        value = source.slice(at + 1, end);
        at = end + 1;
      } else fail("Expected a quoted attribute or markup expression");
      if (component) {
        fields.push({ key: { name: key, offset: keyOffset }, value: typeof value === "string"
          ? { kind: "string", value, offset: keyOffset } : value });
      } else {
        if (typeof value === "string") literal += escapeXml(value);
        else append(value, "attribute");
        literal += '"';
      }
    }
    at++;
    literal += ">";
    while (at < source.length) {
      if (starts("</")) {
        at += 2;
        if (name() !== tag) fail(`Expected closing tag '</${tag}>'`);
        skip();
        if (!starts(">")) fail("Expected '>' after closing tag");
        at++;
        literal += `</${tag}>`;
        return;
      }
      if (starts("<")) element();
      else if (starts("{")) append(interpolation(), "child");
      else {
        const begin = at++;
        while (at < source.length && !starts("<") && !starts("{")) at++;
        literal += escapeXml(source.slice(begin, at));
      }
    }
    fail(`Expected closing tag '</${tag}>'`);
  }
  element();
  parts.push(literal);
  cursor.seek(at, templateContext);
  return { kind: "sceneMarkup", parts, offset };
}

function componentCall(name, fields, offset) {
  const callee = { kind: "identifier", name, offset: offset + 1 };
  const props = { kind: "record", fields, offset };
  return { kind: "call", callee, args: [props], offset };
}

function escapeXml(text) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}
