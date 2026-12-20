import { join, mutable, pop, push } from "jayess:array";
import { includes, slice } from "jayess:string";
import { expect, fail, peek, take } from "./cursor.js";
import { aggregateLiteral, literalField } from "./emit-aggregate-literal.js";
import { valueCall } from "./emit-call.js";
import { textValue, value } from "./rust-expression.js";
import { quote } from "./rust-text.js";
import { requireKnownKind } from "./value-kind.js";

function sceneValue(syntax, read) {
  if (peek(syntax).kind === "markupText") { return value(textValue(take(syntax).text), "string"); }
  expect(syntax, "{");
  const expression = read();
  expect(syntax, "}");
  return expression;
}

function sceneChildren(syntax, read, resolve) {
  const children = mutable([""]);
  pop(children);
  while (peek(syntax).kind !== "markupClose") {
    const child = peek(syntax).kind === "markupOpen" ? readSceneMarkup(syntax, read, resolve) : sceneValue(syntax, read);
    push(children, child.code);
  }
  take(syntax);
  return join(["vec![", join(children, ", "), "]"], "");
}

function requireSceneAttribute(syntax, kind) {
  if (kind !== "" && kind !== "null" && kind !== "number" && kind !== "string" && kind !== "boolean") {
    fail(syntax, "Markup attributes require scalar values");
  }
}

export function readSceneMarkup(syntax, read, resolve) {
  const tag = take(syntax).text;
  const component = includes("ABCDEFGHIJKLMNOPQRSTUVWXYZ", slice(tag, 0, 1));
  if (component && (includes(tag, ".") || includes(tag, "-"))) { fail(syntax, "Expected a component function name"); }
  const callee = component ? resolve(tag) : value("");
  if (component) { requireKnownKind(syntax, callee.valueKind, "function", "JSX component"); }
  const attributes = mutable([""]);
  const keys = mutable([""]);
  pop(attributes);
  pop(keys);
  var childrenProp = false;
  while (peek(syntax).kind === "markupAttribute") {
    const key = take(syntax).text;
    for (const known of keys) {
      if (key === known) { fail(syntax, join(["Duplicate markup attribute '", key, "'"], "")); }
    }
    push(keys, key);
    const operand = sceneValue(syntax, read);
    if (component) {
      if (key === "children") { childrenProp = true; }
      push(attributes, literalField(key, operand.code));
    } else {
      requireSceneAttribute(syntax, operand.valueKind);
      push(attributes, join(["(", quote(key), ", ", operand.code, ")"], ""));
    }
  }
  const empty = take(syntax).kind === "markupEmpty";
  if (childrenProp && !empty) { fail(syntax, "Use either a children prop or nested component children"); }
  const children = empty ? "Vec::new()" : sceneChildren(syntax, read, resolve);
  if (component) {
    if (!empty) { push(attributes, literalField("children", join(["runtime::scene_fragment(", children, ")"], ""))); }
    const args = join(["vec![", aggregateLiteral(attributes, true), "]"], "");
    return value(join(["runtime::scene_component(", valueCall(callee.code, args, false), ")"], ""));
  }
  return value(join(["runtime::scene_element(", quote(tag), ", vec![", join(attributes, ", "), "], ", children,
    empty ? ", true)" : ", false)"], ""));
}
