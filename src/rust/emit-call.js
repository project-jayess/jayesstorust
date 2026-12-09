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
import { emitSuperDispatch } from "./emit-super-dispatch.js";
import { emitMissingClassKey, readClassKey, requireClassKey } from "./emit-class-key.js";
import { nullable } from "../semantic/value-types.js";
import { emitRuntimeClassCall } from "./emit-runtime-class-call.js";

export function emitCall(call, emit, readBinding) {
  if (call.runtimeClassCall) return emitRuntimeClassCall(call, emit, readBinding);
  if (call.superTargets) return emitSuperDispatch(call, emit, readBinding);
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
      if (asset?.index === index) {
        const name = quotedString(asset.name);
        return asset.text ? `include_str!(${name})` : `(${quotedString(asset.format)}, include_bytes!(${name}))`;
      }
      return emitNativeArgument(arg, call.argumentProjections?.[index], emitArgument);
    });
    if (target?.rustSignature) return emitRustCrateCall(target, args, call.args.map(({ type }) => type));
    if (target?.intrinsic) return emitIntrinsic(target.intrinsic, args, call.args.map(({ type }) => type), call.type);
    return `${callee}(${(receiver ? [receiver, ...args] : args).join(", ")})`;
  }

  if (target?.rustPath || target?.intrinsic || target?.rustSignature) {
    const resolved = (emitArgument, receiver) => requireClassKey(call.classKey, invoke(emitArgument, target.rustPath, receiver));
    const snapshot = Boolean(call.classKey);
    if (call.methodReceiver) {
      const receiver = readBinding(call.callee);
      const body = emitCallArguments(call, emit, (emitArgument) => resolved(emitArgument, "_jayess_receiver"), snapshot);
      return `{ let _jayess_receiver = ${receiver}; ${body} }`;
    }
    return emitCallArguments(call, emit, resolved, snapshot);
  }
  const { member } = call.callee;
  const callee = call.staticCallee ? readStatic(call.staticCallee)
    : member ? readField(readBinding(call.callee), member) : readBinding(call.callee);
  if (call.classKey) {
    const { classKey, callableType } = call;
    const selection = readClassKey(classKey, callee, callableType, nullable(callableType));
    const selected = `(_jayess_callee.unwrap_or_else(|| { ${emitMissingClassKey(classKey)} }))`;
    const result = emitCallArguments(call, emit, (emitArgument) => invoke(emitArgument, selected), true);
    return `{ let _jayess_callee = ${selection}; ${result} }`;
  }
  if (!call.spreadArguments) return invoke(emit, `(${callee})`);
  const result = emitCallArguments(call, emit, (emitArgument) => invoke(emitArgument, "_jayess_callee"));
  return `{ let _jayess_callee = ${callee}; ${result} }`;
}
