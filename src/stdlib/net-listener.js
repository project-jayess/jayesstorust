import { requireType } from "../semantic/check-expression.js";
import { canAssign, functionType, isFunctionType, isRecordType } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { requireStringTaskRejections } from "../semantic/task-rejections.js";

export const tcpSocket = "tcpSocket";
export const tcpListener = "tcpListener";
export const tcpCallbackListener = "tcpCallbackListener";
export const isListener = (type) => type === tcpListener || type === tcpCallbackListener;

function listen(arity) {
  const base = typedIntrinsic("net.listen", arity, ([host, port, callback, options], args, fail) => {
    requireType(host, "string", args[0], "TCP hosts", fail);
    requireType(port, "number", args[1], "TCP ports", fail);
    if (!isFunctionType(callback) || callback.parameters.length !== 1 || !canAssign(tcpSocket, callback.parameters[0])) {
      fail(args[2], "net.listen requires a callback accepting a TCP socket");
    }
    if (!callback.storageSafe) fail(args[2], "net.listen requires a callback with cycle-safe captures");
    requireStringTaskRejections(callback.result, args[2], "net.listen", fail);
    if (arity === 4 && (!isRecordType(options) || options.sparse || options.fields.some(([key, type]) =>
      key !== "scheduled" || type !== "boolean"))) {
      fail(args[3], "TCP listener options require an optional boolean scheduled field");
    }
    return tcpCallbackListener;
  });
  return { ...base, checkArguments([host, port, callback, ...options], check) {
    return [check(host), check(port), check(callback, functionType([tcpSocket], "null")), ...options.map((arg) => check(arg))];
  } };
}

export const listenBuiltin = { ...listen(3), overloads: new Map([[4, listen(4)]]) };
