import { emitThrow } from "./emit-exceptions.js";
import { checkedExitStatus } from "./host-process-values.js";

const status = "_JAYESS_EXIT_STATUS";

export const exitStatusStorage = `static ${status}: std::sync::Mutex<Option<i32>> = std::sync::Mutex::new(None);`;

export function emitExitStatus(value, operation, action) {
  return checkedExitStatus(value, emitThrow(`"${operation}: expected a signed 32-bit integer status"`), action);
}

export function emitSystemExitCode(value) {
  return emitExitStatus(value, "system.exitCode", `*crate::${status}.lock().unwrap() = Some(code as i32); code`);
}

export const configuredExitStatus = `crate::${status}.lock().unwrap().unwrap_or(status)`;
