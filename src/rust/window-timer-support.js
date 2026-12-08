export function windowTimerSupport(enabled) {
  return `
fn jayess_window_timer_timeout(fallback: std::time::Duration) -> std::time::Duration {
    ${enabled ? `jayess_timer_next_deadline().map_or(fallback, |deadline| {
        fallback.min(deadline.saturating_duration_since(std::time::Instant::now()))
    })` : "fallback"}
}

fn jayess_window_dispatch_timers() {
    ${enabled ? `let now = std::time::Instant::now();
    while jayess_timer_dispatch_before(Some(now)) {}` : ""}
}
`;
}
