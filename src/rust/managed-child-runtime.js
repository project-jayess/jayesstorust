export const managedChildRuntime = `
struct RunningChild(std::process::Child);

impl Drop for RunningChild {
    fn drop(&mut self) {
        if !matches!(self.0.try_wait(), Ok(Some(_))) {
            let _ = self.0.kill();
            let _ = self.0.wait();
        }
    }
}

fn subprocess_duration(millis: f64) -> Result<std::time::Duration, &'static str> {
    if !(millis >= 0.0 && millis < u64::MAX as f64 && millis.fract() == 0.0) {
        return Err("subprocess: timeoutMillis must be a whole nonnegative duration");
    }
    Ok(std::time::Duration::from_millis(millis as u64))
}

fn wait_managed_child(
    child: &mut RunningChild,
    started: std::time::Instant,
    timeout: Option<std::time::Duration>,
    cancelled: impl Fn() -> bool,
    mut pause: impl FnMut(std::time::Duration) -> bool,
) -> std::io::Result<(std::process::ExitStatus, bool, bool)> {
    let mut stopping = false;
    loop {
        if let Some(status) = child.0.try_wait()? { return Ok((status, false, false)); }
        stopping |= cancelled();
        let remaining = timeout.map(|duration| duration.saturating_sub(started.elapsed()));
        let timed_out = !stopping && remaining.is_some_and(|time| time.is_zero());
        if stopping || timed_out {
            if let Err(error) = child.0.kill() {
                if let Some(status) = child.0.try_wait()? { return Ok((status, false, false)); }
                return Err(error);
            }
            return Ok((child.0.wait()?, true, timed_out));
        }
        let tick = std::time::Duration::from_millis(5);
        stopping = pause(remaining.map_or(tick, |time| time.min(tick)));
    }
}
`;
