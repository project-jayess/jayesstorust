import { saveMarkupFrames } from "./generator-markup-operands.js";
import { appendSceneAttribute, finishSceneAttributes, isSceneHandler } from "./scene-attributes.js";

export function parseSceneMarkup(cursor, parseExpression, generator) {
  const { source, failAt } = cursor;
  const { offset, templateContext } = cursor.current;
  let at = offset;
  const root = markupFrame();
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
  function interpolation(frame, component) {
    cursor.seek(at + 1);
    const read = () => parseExpression(cursor);
    const expression = generator
      ? generator.readAfter(read, (save) => saveMarkupFrames(frame, component, save))
      : read();
    if (cursor.current.text !== "}") cursor.fail("Expected '}' after markup expression");
    at = cursor.current.offset + 1;
    return expression;
  }
  function element(frame) {
    const tagOffset = at;
    at++;
    const tag = name();
    const component = /^[A-Z]/u.test(tag);
    if (component && !/^[A-Za-z_]\w*$/u.test(tag)) fail("Expected a component function name");
    if (!component) frame.literal += `<${tag}`;
    const attributes = new Set();
    const fields = [];
    const call = component ? componentCall(tag, fields, tagOffset) : undefined;
    const element = { offset: tagOffset, handlers: [] };
    while (true) {
      const before = at;
      skip();
      if (starts("/>")) {
        at += 2;
        if (call) append(frame, call, "component");
        else {
          finishSceneAttributes(element, fail);
          frame.literal += "/>";
        }
        return;
      }
      if (starts(">")) break;
      if (before === at) fail("Expected whitespace before a markup attribute");
      const keyOffset = at;
      const key = name();
      if (attributes.has(key)) fail(`Duplicate markup attribute '${key}'`);
      attributes.add(key);
      skip();
      if (!starts("=")) fail("Expected '=' after markup attribute");
      at++;
      skip();
      const quote = source[at];
      let value;
      if (starts("{")) value = interpolation(frame, call);
      else if (!component && isSceneHandler(key)) fail("Scene handler props require an expression");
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
        appendSceneAttribute(frame, element, key, keyOffset, value, append, escapeXml);
      }
    }
    at++;
    if (call) {
      if (attributes.has("children")) fail("Use either a children prop or nested component children");
      const childrenOffset = at;
      const children = markupFrame(frame, call);
      content(tag, children);
      fields.push({ key: { name: "children", offset: childrenOffset }, value: markup(children, childrenOffset) });
      append(frame, call, "component");
    } else {
      finishSceneAttributes(element, fail);
      frame.literal += ">";
      content(tag, frame);
      frame.literal += `</${tag}>`;
    }
  }
  function content(tag, frame) {
    while (at < source.length) {
      if (starts("</")) {
        at += 2;
        if (name() !== tag) fail(`Expected closing tag '</${tag}>'`);
        skip();
        if (!starts(">")) fail("Expected '>' after closing tag");
        at++;
        return;
      }
      if (starts("<")) element(frame);
      else if (starts("{")) append(frame, interpolation(frame), "child");
      else {
        const begin = at++;
        while (at < source.length && !starts("<") && !starts("{")) at++;
        frame.literal += escapeXml(source.slice(begin, at));
      }
    }
    fail(`Expected closing tag '</${tag}>'`);
  }
  element(root);
  cursor.seek(at, templateContext);
  return markup(root, offset);
}

function markupFrame(parent, component) {
  return { parts: [], literal: "", parent, component };
}

function markup(frame, offset) {
  return { kind: "sceneMarkup", parts: [...frame.parts, frame.literal], offset };
}

function append(frame, expression, context) {
  if (frame.literal) frame.parts.push(frame.literal);
  frame.literal = "";
  const part = { expression, context };
  frame.parts.push(part);
  return part;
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
