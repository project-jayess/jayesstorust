import { checkedExitStatus, invalidEnvironmentKey } from "../rust/host-process-values.js";

export function runtime_process_info() {
  const exit = checkedExitStatus("number(&args[0])", 'fault("process.exit: expected a signed 32-bit integer status");',
    "std::process::exit(code as i32)");
  const status = checkedExitStatus("number(&args[0])", 'fault("system.exitCode: expected a signed 32-bit integer status");',
    "*EXIT_STATUS.lock().expect(\"process exit status\") = Some(code as i32); V::Number(code)");
  return `
fn native_text(value: std::ffi::OsString, operation: &str) -> V {
    V::text(value.into_string().unwrap_or_else(|_| fault(&format!("{operation}: value is not UTF-8"))))
}

pub fn process_argv(_args: Vec<V>) -> V {
    V::sequence(std::env::args_os().map(|value| native_text(value, "process.argv")).collect())
}

pub fn process_cwd(_args: Vec<V>) -> V {
    native_text(io_result(std::env::current_dir(), "process.cwd").into_os_string(), "process.cwd")
}

fn process_environment(key: &V, operation: &str) -> Option<std::ffi::OsString> {
    let key = text(key);
    if ${invalidEnvironmentKey("key")} { fault(&format!("{operation}: invalid environment key")); }
    std::env::var_os(key)
}

pub fn process_getEnv(args: Vec<V>) -> V {
    process_environment(&args[0], "process.getEnv").map_or(V::Null, |value| native_text(value, "process.getEnv"))
}

pub fn process_hasEnv(args: Vec<V>) -> V {
    V::Bool(process_environment(&args[0], "process.hasEnv").is_some())
}

fn environment_snapshot() -> Vec<(std::ffi::OsString, std::ffi::OsString)> {
    let mut values: Vec<_> = std::env::vars_os().collect();
    values.sort_unstable_by(|left, right| left.0.cmp(&right.0));
    values
}

pub fn process_envKeys(_args: Vec<V>) -> V {
    V::sequence(environment_snapshot().into_iter().map(|(key, _)| native_text(key, "process.envKeys")).collect())
}

pub fn process_envEntries(_args: Vec<V>) -> V {
    V::sequence(environment_snapshot().into_iter().map(|(key, value)| {
        V::record(vec![("key", native_text(key, "process.envEntries")), ("value", native_text(value, "process.envEntries"))])
    }).collect())
}

pub fn process_exit(args: Vec<V>) -> V ${exit}

static EXIT_STATUS: std::sync::Mutex<Option<i32>> = std::sync::Mutex::new(None);

pub fn system_exitCode(args: Vec<V>) -> V ${status}

pub fn finish_status(value: V) -> Option<i32> {
    let configured = *EXIT_STATUS.lock().expect("process exit status");
    let fallback = if let V::Number(code) = value { Some(code as i32) } else { None };
    configured.or(fallback)
}

pub fn finish_process(value: V) {
    if let Some(code) = finish_status(value) { std::process::exit(code); }
}
`;
}
