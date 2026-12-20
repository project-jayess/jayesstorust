export const timerDurationRuntime = `
fn timer_duration(millis: f64, repeating: bool) -> Result<std::time::Duration, &'static str> {
    let duration = std::time::Duration::try_from_secs_f64(millis / 1000.0)
        .map_err(|_| "timers: expected a finite nonnegative duration")?;
    if millis < 0.0 { return Err("timers: expected a finite nonnegative duration"); }
    if repeating && duration.is_zero() { return Err("timers.setInterval: expected a positive duration"); }
    Ok(duration)
}
`;
