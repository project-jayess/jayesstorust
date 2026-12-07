import { convertValue } from "./emit-union.js";
import { completion } from "./emit-completion.js";
import { exceptionMarker, exceptionPayloadType, taggedException } from "./exception-payload.js";

export function emitThrow(value) {
  return `std::panic::resume_unwind(Box::new((${exceptionMarker}, (${value}).to_string())));`;
}

export function emitTry(statement, indent, emitStatements, returnValue, transfer) {
  const inner = indent + "    ";
  const boundary = completion(statement.tryReturns, statement.tryTransfers);
  const protectedBody = emitStatements(statement.body, inner, boundary);
  const success = boundary.arms(inner, statement.tryContinues, returnValue, transfer);
  const failure = statement.handler ? `match payload.downcast::<${exceptionPayloadType}>() {
${inner}    Ok(message) if ${taggedException("message")} => {
${inner}        let _jayess_caught = std::rc::Rc::<str>::from(message.1);
${emitStatements(statement.handler, inner + "        ")}${inner}    },
${inner}    Ok(payload) => std::panic::resume_unwind(payload),
${inner}    Err(payload) => std::panic::resume_unwind(payload),
${inner}}` : "std::panic::resume_unwind(payload)";
  return `match std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
${protectedBody}${inner}${boundary.fallback}
${indent}})) {
${inner}${success}
${inner}Err(payload) => ${failure},
${indent}}`;
}

export function emitFinally(statement, indent, emitStatements, returnValue, transfer, returnType) {
  const inner = indent + "    ";
  const nested = inner + "    ";
  const pending = completion(statement.pendingReturns, statement.pendingTransfers);
  const run = emitTry(statement, nested, (body, at, boundary = pending) =>
    emitStatements(body, at, boundary, statement.pendingType), pending.returnValue, pending.transfer);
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
  return `{
${inner}let completion = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
${nested}${run}
${nested}${pending.fallback}
${inner}}));
${cleanup}${replay}${indent}}`;
}

export function emitMain(main, initialize, exitStatus) {
  return `fn main() {
    match std::panic::catch_unwind(|| {
${initialize ? "        jayess_initialize();\n" : ""}        ${main}() as i32
    }) {
        Ok(status) => std::process::exit(${exitStatus}),
        Err(payload) => match payload.downcast::<${exceptionPayloadType}>() {
            Ok(message) if ${taggedException("message")} => {
                eprintln!("Uncaught Jayess exception: {}", message.1);
                std::process::exit(1);
            },
            Ok(payload) => std::panic::resume_unwind(payload),
            Err(payload) => std::panic::resume_unwind(payload),
        },
    }
}`;
}
