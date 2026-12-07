import { emitThrow } from "./emit-exceptions.js";
import { emitEquality } from "./emit-nullable.js";
import { emitAggregate } from "./emit-object.js";
import { emitSubprocessStdout, emitSubprocessText } from "./emit-subprocess-stdout.js";

export function emitCapturedSubprocess(operation, execute, projection) {
  if (projection) return emitSubprocessStdout(operation, execute, projection);
  return `let (output, killed, timed_out) = ${execute};
    let text = |bytes, stream| ${emitSubprocessText(operation, "bytes", "stream")};
    ${emitAggregate(['text(output.stdout, "stdout")', 'text(output.stderr, "stderr")',
      "output.status.code().map(f64::from)", "killed", "timed_out"])}`;
}

export function emitSubprocessResult(operation, code, type) {
  const index = (key) => type.fields.findIndex(([name]) => name === key);
  const exit = index("exitCode");
  const check = emitEquality(`fields.${exit}`, "0.0_f64", type.fields[exit][1], "number");
  const success = `let success = { let fields = result.borrow(); !fields.${index("killed")} && ${check} };`;
  const finish = operation === "subprocess.ok" ? "success" :
    `if !success { ${emitThrow(`result.borrow().${index("stderr")}`)} } result`;
  return `{ let result = ${code}; ${success} ${finish} }`;
}
