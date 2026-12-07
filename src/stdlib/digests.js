import { requireType } from "../semantic/check-expression.js";
import { deferredBuiltins } from "./deferred-builtins.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { ringDependency as dependency } from "./ring-dependency.js";

const operation = (module, name, input, returnType) =>
  [name, { intrinsic: `${module}.${name}`, parameterTypes: [input], returnType, dependency }];

export const cryptoDigestBuiltins = new Map(["sha1", "sha256", "sha512"].map((name) =>
  operation("crypto", name, "bytes", "bytes")));

const files = ["sha1FileSync", "sha256FileSync", "sha256TextFileSync"].map((name) =>
  operation("hash", name, "string", "string"));

function streamDigest(name) {
  const intrinsic = `hash.${name}`;
  const result = { kind: "asyncTask", result: "string" };
  const base = typedIntrinsic(intrinsic, 2, ([stream, size], args, fail) => {
    if (!["fileReadStream", "subprocessStream"].includes(stream)) fail(args[0], `${intrinsic} requires a readable stream`);
    requireType(size, "number", args[1], "Hash chunk size", fail);
    return result;
  });
  return [name, { ...base, resolveIntrinsic(types, args, fail) {
    return { ...base.resolveIntrinsic(types, args, fail), dependency };
  } }];
}

export const hashBuiltins = new Map([
  ...["sha1", "sha256"].flatMap((algorithm) => [
    operation("hash", `${algorithm}Bytes`, "bytes", "string"),
    operation("hash", `${algorithm}Text`, "string", "string"),
  ]),
  ...files, ...deferredBuiltins(files),
  ...["streamSha1", "streamSha256"].map(streamDigest),
]);
