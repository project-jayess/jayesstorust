import { join } from "jayess:array";
import { logOutputRuntime } from "../rust/log-output-runtime.js";

export function runtimeLog() {
  return join([logOutputRuntime, `
fn log_message(level: &str, message: &V) -> V {
    log_output(level, text(message));
    V::Null
}

pub fn log_debug(args: Vec<V>) -> V { log_message("debug", &args[0]) }
pub fn log_info(args: Vec<V>) -> V { log_message("info", &args[0]) }
pub fn log_warn(args: Vec<V>) -> V { log_message("warn", &args[0]) }
pub fn log_error(args: Vec<V>) -> V { log_message("error", &args[0]) }
pub fn log_withLevel(args: Vec<V>) -> V { log_message(text(&args[0]), &args[1]) }
pub fn log_formatJson(args: Vec<V>) -> V {
    let value = V::record(vec![("level", V::text(text(&args[0]))), ("value", args[1].clone())]);
    write_json(&value, 0)
}
`], "");
}
