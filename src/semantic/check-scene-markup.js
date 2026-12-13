import { valueAlternatives } from "./value-types.js";
import { sceneMarkupRuntime } from "../stdlib/skia-scene.js";

export function checkSceneMarkup(parts, check, fail, useRuntime) {
  let interactive = false;
  for (const part of parts) {
    if (typeof part === "string") continue;
    const { expression, context } = part;
    const type = check(expression);
    if (context === "listener") {
      interactive ||= type !== "null";
      continue;
    }
    if (part.targetId !== undefined && type !== "string") {
      fail(expression, "An id used by scene handlers must be a string");
    }
    if (context === "component" && !valueAlternatives(type).every(isMarkup)) {
      fail(expression, "Scene components must return markup");
    }
    for (const member of valueAlternatives(type)) {
      if (isMarkup(member)) {
        if (context === "attribute") fail(expression, "Markup cannot be used as an XML attribute value");
      } else if (!["string", "number", "boolean", "null"].includes(member)
        && (context !== "child" || !isMarkupChildCollection(member))) {
        fail(expression, "Markup expressions require a scalar value or child markup");
      }
      interactive ||= hasSceneListeners(member);
    }
  }
  if (!interactive) return "markup";
  useRuntime(sceneMarkupRuntime);
  return "interactiveMarkup";
}

export function isMarkupChildCollection(type) {
  if (type?.kind === "array") return type.fields.every(([, item]) => isMarkupChild(item));
  if (type?.kind === "sequence" || type?.kind === "vector") return isMarkupChild(type.element);
  return false;
}

function isMarkupChild(type) {
  return valueAlternatives(type).every((member) =>
    isMarkup(member) || member === "null" || isMarkupChildCollection(member));
}

function isMarkup(type) {
  return type === "markup" || type === "interactiveMarkup";
}

function hasSceneListeners(type) {
  return valueAlternatives(type).some((member) => {
    if (member === "interactiveMarkup") return true;
    if (member?.kind === "array") return member.fields.some(([, item]) => hasSceneListeners(item));
    if (member?.kind === "sequence" || member?.kind === "vector") return hasSceneListeners(member.element);
    return false;
  });
}
