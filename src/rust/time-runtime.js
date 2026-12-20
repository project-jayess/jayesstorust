export const timeRuntime = `
fn _jayess_monotonic_millis() -> f64 {
    static ORIGIN: std::sync::OnceLock<std::time::Instant> = std::sync::OnceLock::new();
    ORIGIN.get_or_init(std::time::Instant::now).elapsed().as_secs_f64() * 1000.0
}

fn _jayess_checked_duration(value: f64, operation: &str, convert: impl FnOnce(f64) -> f64) -> Result<f64, String> {
    if !value.is_finite() { return Err(format!("{operation}: expected a finite number")); }
    let result = convert(value);
    if !result.is_finite() { return Err(format!("{operation}: duration out of range")); }
    Ok(result)
}

fn _jayess_format_duration(value: f64) -> Result<String, &'static str> {
    if !value.is_finite() { return Err("time.formatDuration: expected a finite number"); }
    let rounded = value.abs().round();
    let mut text = String::new();
    if value < 0.0 && rounded != 0.0 { text.push('-'); }
    let minutes = (rounded / 60_000.0).floor();
    let seconds = (rounded % 60_000.0 / 1000.0).floor();
    let milliseconds = rounded % 1000.0;
    if minutes != 0.0 { text.push_str(&format!("{minutes}m")); }
    if seconds != 0.0 { text.push_str(&format!("{seconds}s")); }
    if milliseconds != 0.0 || rounded == 0.0 { text.push_str(&format!("{milliseconds}ms")); }
    Ok(text)
}
`;
