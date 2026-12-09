import { convertValue } from "./emit-union.js";
import { completion } from "./emit-completion.js";
import { exceptionPayloadType, taggedException } from "./exception-payload.js";
import { emitCaughtValue } from "./emit-local-exception.js";

export { emitThrow } from "./exception-payload.js";

export function emitProtected(body, asynchronous) {
  return asynchronous ? `crate::jayess_catch_future(async {${body}}).await`
    : `std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {${body}}))`;
}

export function emitTry(statement, indent, emitStatements, returnValue, transfer, asynchronous) {
  const inner = indent + "    ";
  const boundary = completion(statement.tryReturns, statement.tryTransfers);
  const protectedBody = emitStatements(statement.body, inner, boundary);
  const success = boundary.arms(inner, statement.tryContinues, returnValue, transfer);
  const binding = statement.handler?.[0]?.value?.kind === "caughtMessage" ? "_jayess_caught" : "_";
  const failure = statement.handler ? `{
${inner}    let ${binding} = ${emitCaughtValue(statement.localCatch)};
${emitStatements(statement.handler, inner + "    ")}${inner}}` : "std::panic::resume_unwind(payload)";
  const checked = emitProtected(`\n${protectedBody}${inner}${boundary.fallback}\n${indent}`, asynchronous);
  return `match ${checked} {
${inner}${success}
${inner}Err(payload) => ${failure},
${indent}}`;
}

export function emitFinally(statement, indent, emitStatements, returnValue, transfer, returnType, asynchronous) {
  const inner = indent + "    ";
  const nested = inner + "    ";
  const pending = completion(statement.pendingReturns, statement.pendingTransfers);
  const run = emitTry(statement, nested, (body, at, boundary = pending) =>
    emitStatements(body, at, boundary, statement.pendingType), pending.returnValue, pending.transfer, asynchronous);
  const cleanup = emitStatements(statement.cleanup, inner);
  let replay = "";
  if (statement.cleanupContinues) {
    const success = pending.arms(nested, statement.pendingContinues,
      (value) => returnValue(convertValue(value, statement.pendingType, returnType)), transfer);
    replay = `${inner}match completion {
${nested}${success}
${nested}Err(payload) => std::panic::resume_unwind(payload),
${inner}}\n`;
  }
  const checked = emitProtected(`\n${nested}${run}\n${nested}${pending.fallback}\n${inner}`, asynchronous);
  return `{\n${inner}let completion = ${checked};\n${cleanup}${replay}${indent}}`;
}

export function emitMain(main, initialize, exitStatus, typedThrows) {
  const execute = main.returnType === "number" ? `${main.rustName}() as i32` : `${main.rustName}(); 0_i32`;
  const other = typedThrows ? `match payload.downcast::<crate::JayessTypedThrow>() {
                Ok(mut value) => {
                    eprintln!("Uncaught Jayess exception: {}", value.describe());
                    std::process::exit(1);
                },
                Err(payload) => std::panic::resume_unwind(payload),
            }` : "std::panic::resume_unwind(payload)";
  return `fn main() {
    match std::panic::catch_unwind(|| {
${initialize ? "        jayess_initialize();\n" : ""}        ${execute}
    }) {
        Ok(status) => std::process::exit(${exitStatus}),
        Err(payload) => match payload.downcast::<${exceptionPayloadType}>() {
            Ok(message) if ${taggedException("message")} => {
                eprintln!("Uncaught Jayess exception: {}", message.1);
                std::process::exit(1);
            },
            Ok(payload) => std::panic::resume_unwind(payload),
            Err(payload) => ${other},
        },
    }
}`;
}
