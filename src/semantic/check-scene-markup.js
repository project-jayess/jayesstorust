import { valueAlternatives } from "./value-types.js";

export function checkSceneMarkup(parts, check, fail) {
  for (const part of parts) {
    if (typeof part === "string") continue;
    const { expression, context } = part;
    const type = check(expression);
    if (context === "component" && type !== "markup") {
      fail(expression, "Scene components must return markup");
    }
    for (const member of valueAlternatives(type)) {
      if (member === "markup") {
        if (context === "attribute") fail(expression, "Markup cannot be used as an XML attribute value");
      } else if (!["string", "number", "boolean", "null"].includes(member)) {
        fail(expression, "Markup expressions require a scalar value or child markup");
      }
    }
  }
  return "markup";
}
