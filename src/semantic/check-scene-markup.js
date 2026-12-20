import { valueAlternatives } from "./value-types.js";

export function checkSceneMarkup(parts, check, fail) {
  for (const part of parts) {
    if (typeof part === "string") continue;
    const { expression, context } = part;
    const alternatives = valueAlternatives(check(expression));
    if (context === "component" && !alternatives.every((type) => type === "markup")) {
      fail(expression, "JSX components must return markup");
    }
    for (const type of alternatives) {
      if (type === "markup") {
        if (context === "attribute") fail(expression, "Markup cannot be used as an XML attribute value");
      } else if (!["string", "number", "boolean", "null"].includes(type)
        && (context !== "child" || !isMarkupChildCollection(type))) {
        fail(expression, "Markup expressions require a scalar value or child markup");
      }
    }
  }
  return "markup";
}

export function isMarkupChildCollection(type) {
  if (type?.kind === "array") return type.fields.every(([, item]) => isMarkupChild(item));
  if (type?.kind === "sequence" || type?.kind === "vector") return isMarkupChild(type.element);
  return false;
}

function isMarkupChild(type) {
  return valueAlternatives(type).every((member) =>
    member === "markup" || member === "null" || isMarkupChildCollection(member));
}
