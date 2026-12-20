export const logOutputRuntime = `
fn log_output(level: &str, message: &str) {
    if matches!(level, "warn" | "error") { eprintln!("[{level}] {message}"); }
    else { println!("[{level}] {message}"); }
}
`;
