const token = "cancellationToken";

function task(name, parameterTypes, result) {
  return [name, { intrinsic: `async.${name}`, parameterTypes, returnType: { kind: "asyncTask", result } }];
}

export const asyncCancellationBuiltins = [
  task("whenCancelled", [token], "string"),
  task("sleepWithCancellation", ["number", token], "null"),
];
