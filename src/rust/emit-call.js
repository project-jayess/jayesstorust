import { emitAsyncSpawn } from "./emit-async-spawn.js";
import { emitCallArguments } from "./emit-call-arguments.js";
import { emitIntrinsic } from "./emit-intrinsic.js";
import { readStatic } from "./emit-module-state.js";
import { emitNativeArgument } from "./emit-native-argument.js";
import { readField } from "./emit-object.js";
import { emitRustCrateCall } from "./emit-rust-crate-call.js";
import { emitThreadSpawn } from "./emit-thread.js";
import { emitCallableArguments } from "./emit-callable-arguments.js";
import { emitWorkerBatch } from "./emit-workqueue.js";
import { quotedString } from "./value-types.js";

export function emitCall(call, emit, readBinding) {
  const { target } = call;
  if (target?.workerBatch) return emitWorkerBatch(target.workerBatch, emit);
  if (target?.worker) {
    const input = call.args[1];
    const spawn = target.intrinsic === "async.spawn" ? emitAsyncSpawn : emitThreadSpawn;
    return spawn(target.worker, emit(input, false), input.type, target.returnType);
  }

  function invoke(emitArgument, callee, receiver) {
    if (call.callableType) return `${callee}(${emitCallableArguments(call.args, call.callableType, emitArgument)})`;
    const args = call.args.map((arg, index) => {
      const asset = call.embeddedAsset;
      if (asset?.index === index) return `(${quotedString(asset.format)}, include_bytes!(${quotedString(asset.name)}))`;
      return emitNativeArgument(arg, call.argumentProjections?.[index], emitArgument);
    });
    if (target?.rustSignature) return emitRustCrateCall(target, args, call.args.map(({ type }) => type));
    if (target?.intrinsic) return emitIntrinsic(target.intrinsic, args, call.args.map(({ type }) => type), call.type);
    return `${callee}(${(receiver ? [receiver, ...args] : args).join(", ")})`;
  }

  if (target?.rustPath || target?.intrinsic || target?.rustSignature) {
    if (call.methodReceiver) {
      const receiver = readBinding(call.callee);
      const body = emitCallArguments(call, emit, (emitArgument) =>
        invoke(emitArgument, target.rustPath, "_jayess_receiver"));
      return `{ let _jayess_receiver = ${receiver}; ${body} }`;
    }
    return emitCallArguments(call, emit, (emitArgument) => invoke(emitArgument, target.rustPath));
  }
  const { member } = call.callee;
  const callee = call.staticCallee ? readStatic(call.staticCallee)
    : member ? readField(readBinding(call.callee), member) : readBinding(call.callee);
  if (!call.spreadArguments) return invoke(emit, `(${callee})`);
  const result = emitCallArguments(call, emit, (emitArgument) => invoke(emitArgument, "_jayess_callee"));
  return `{ let _jayess_callee = ${callee}; ${result} }`;
}
