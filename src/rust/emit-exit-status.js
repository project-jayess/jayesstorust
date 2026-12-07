import { emitThrow } from "./emit-exceptions.js";

const status = "_JAYESS_EXIT_STATUS";

export const exitStatusStorage = `static ${status}: std::sync::Mutex<Option<i32>> = std::sync::Mutex::new(None);`;

export function emitExitStatus(value, operation, action) {
  return `{
    let code: f64 = ${value};
    if !(code.fract() == 0.0 && (i32::MIN as f64..=i32::MAX as f64).contains(&code)) {
      ${emitThrow(`"${operation}: expected a signed 32-bit integer status"`)}
    }
    ${action}
  }`;
}

export function emitSystemExitCode(value) {
  return emitExitStatus(value, "system.exitCode", `*crate::${status}.lock().unwrap() = Some(code as i32); code`);
}

export const configuredExitStatus = `crate::${status}.lock().unwrap().unwrap_or(status)`;
