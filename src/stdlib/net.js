import { nullable } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { deferredBuiltins } from "./deferred-builtins.js";
import { isListener, listenBuiltin, tcpCallbackListener, tcpListener as server, tcpSocket as socket } from "./net-listener.js";

const operation = (name, parameterTypes, returnType) =>
  [name, { intrinsic: `net.${name}`, parameterTypes, returnType }];
const [, connect] = operation("connectSync", ["string", "number"], socket);
const options = { projectedFields: [{
  name: "timeoutMillis", type: "number", default: { kind: "number", value: 0 },
}] };
const [, connectOptions] = operation("connectSync", ["string", "number", options], socket);
const endpointArgs = ["string", "number", options];

function endpoint(name, result) {
  return [name, typedIntrinsic(`net.${name}`, 1, ([type], [node], fail) => {
    if (type !== socket && !isListener(type)) fail(node, `net.${name} requires a TCP socket or listener`);
    return result;
  })];
}

const deferred = [
  ["connectSync", { ...connect, overloads: new Map([[3, connectOptions]]) }],
  operation("connectWithCancellationSync", [...endpointArgs, "cancellationToken"], socket),
  operation("connectWithTimeoutSync", [...endpointArgs, "number"], socket),
  operation("connectWithTimeoutAndCancellationSync", [...endpointArgs, "number", "cancellationToken"], socket),
  ["acceptSync", typedIntrinsic("net.acceptSync", 1, ([type], [arg], fail) => {
    if (!isListener(type)) fail(arg, "net.accept requires a TCP listener");
    return socket;
  })],
  operation("dispatchSync", [tcpCallbackListener], "null"),
  operation("readSync", [socket], nullable("bytes")),
  operation("writeSync", [socket, "bytes"], "null"),
  operation("readWithCancellationSync", [socket, "cancellationToken"], nullable("bytes")),
  operation("writeWithCancellationSync", [socket, "bytes", "cancellationToken"], "null"),
];

export const netBuiltins = new Map([
  ...deferredBuiltins(deferred),
  operation("bind", ["string", "number"], server),
  ["listen", listenBuiltin],
  endpoint("localAddress", "string"), endpoint("localPort", "number"), endpoint("close", "null"),
  operation("remoteAddress", [socket], "string"),
  operation("remotePort", [socket], "number"),
  operation("isSocket", ["any"], "boolean"),
  operation("isPollingListener", ["any"], "boolean"),
]);
