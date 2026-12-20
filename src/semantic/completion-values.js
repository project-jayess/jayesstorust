import { isCollectionMember } from "./collection-member.js";
import { storedFields } from "../ast/aggregate-fields.js";
import { isTransferable } from "./thread-values.js";
import { isAggregateType, isFunctionType, isNativeHandleType, joinTypes, valueAlternatives } from "./value-types.js";

export const defaultCompletionType = joinTypes(["null", "boolean", "number", "string", "bytes"]);

// These handles cannot gain a reference to the iterator retaining them.
const closedHandles = new Set([
  "mapHandle", "setHandle",
  "nativeMedia",
  // Stored listeners, handlers, and body producers require cycle-safe captures.
  "tcpCallbackListener", "httpServer", "httpReply", "nativeWindow", "expressApp", "expressRouter", "expressReply", "expressBodyParser",
  "expressContext", "expressMiddleware", "expressSession",
]);

export function isShapedCompletion(type) {
  if (type === "markup") return true;
  if (closedHandles.has(type) || (isNativeHandleType(type) && isCollectionMember(type))) return true;
  // Registration permits only listeners with cycle-safe captures.
  if (type?.kind === "eventEmitter") return true;
  if (type?.kind === "iterator" || type?.kind === "asyncTask") return type.storageSafe === true;
  if (type?.kind === "channel") return isTransferable(type.element, false);
  if (type?.kind === "threadHandle") return isTransferable(type.result);
  if (isFunctionType(type)) return type.storageSafe === true;
  if (isAggregateType(type)) return storedFields(type).every(([, field]) => isCompletionExample(field));
  return ["sequence", "vector", "dictionary"].includes(type?.kind) && isCompletionExample(type.element);
}

export function isCompletionExample(type) {
  return valueAlternatives(type).every((member) => isCollectionMember(member) || isShapedCompletion(member));
}
