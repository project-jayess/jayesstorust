import { requireType } from "../semantic/check-expression.js";
import { isTransferable } from "../semantic/thread-values.js";
import { canAssign, nullable } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

const operation = (name, arity, result) => typedIntrinsic(`channel.${name}`, arity, result);

function messageType(types, args, fail) {
  if (types[0]?.kind !== "channel") fail(args[0], "Expected a channel handle");
  return types[0].element;
}

export const channelBuiltins = new Map([
  ["create", operation("create", 1, ([type], [arg], fail) => {
    if (!isTransferable(type, false)) fail(arg, "channel.create requires a transferable message example without handles");
    return { kind: "channel", element: type };
  })],
  ["send", operation("send", 2, (types, args, fail) => {
    const expected = messageType(types, args, fail);
    if (!canAssign(types[1], expected)) requireType(types[1], expected, args[1], "Channel messages", fail);
    return "null";
  })],
  ...["receive", "receiveBlocking"].map((name) =>
    [name, operation(name, 1, (types, args, fail) => nullable(messageType(types, args, fail)))]),
  ["receiveWithin", operation("receiveWithin", 2, (types, args, fail) => {
    const element = messageType(types, args, fail);
    requireType(types[1], "number", args[1], "Channel timeout", fail);
    return nullable(element);
  })],
  ["close", operation("close", 1, (types, args, fail) => {
    messageType(types, args, fail);
    return "null";
  })],
  ["isClosed", operation("isClosed", 1, (types, args, fail) => {
    messageType(types, args, fail);
    return "boolean";
  })],
]);
