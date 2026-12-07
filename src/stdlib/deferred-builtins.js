const taskType = (result) => ({ kind: "asyncTask", result });
export function deferredBuiltins(operations, execution = "deferred") {
  const taskTarget = (target) => ({
    ...target, intrinsic: `${execution}.${target.intrinsic}`, returnType: taskType(target.returnType),
  });
  const wrap = (operation) => ({
    ...(operation.resolveIntrinsic ? {
      ...operation,
      inferReturnType: (...args) => taskType(operation.inferReturnType(...args)),
      resolveIntrinsic: (...args) => taskTarget(operation.resolveIntrinsic(...args)),
    } : taskTarget(operation)),
    ...(operation.overloads && {
      overloads: new Map([...operation.overloads].map(([arity, overload]) => [arity, wrap(overload)])),
    }),
  });
  return operations.map(([name, operation]) => [name.slice(0, -4), wrap(operation)]);
}
