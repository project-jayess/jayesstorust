import { join } from "jayess:array";

export function windowTimerRuntime(timers) {
  const deadline = timers
    ? "next_timer(None).map_or(fallback, |(deadline, _)| fallback.min(deadline.saturating_duration_since(Instant::now())))"
    : "fallback";
  return join([
    "pub(crate) fn window_timer_timeout(fallback: std::time::Duration) -> std::time::Duration {\n    ",
    deadline, "\n}\n",
    "pub(crate) fn window_dispatch_timers() {\n",
    timers ? `    drive_task(std::future::poll_fn(|context| {
        let now = Instant::now();
        while dispatch_scheduler_source(context, Some(now), true) {}
        Poll::Ready(())
    }));
` : "", "}\n",
  ], "");
}
