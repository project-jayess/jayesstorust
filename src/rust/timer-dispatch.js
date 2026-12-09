export const timerDispatch = `
type JayessTimerFuture = std::pin::Pin<Box<dyn std::future::Future<Output = bool>>>;
type JayessRunTimer = fn(JayessTimerFuture) -> bool;

enum JayessTimerCallback {
    Sync(Box<dyn Fn() -> bool>),
    Async { start: Box<dyn Fn() -> JayessTimerFuture>, run: JayessRunTimer },
}

fn jayess_timer_schedule(
    millis: f64, repeating: bool, invoke: impl Fn() + 'static, captures_failure: Option<JayessTimerFailure>,
) -> JayessTimerToken {
    let duration = jayess_timer_duration(millis, repeating);
    let callback = JayessTimerCallback::Sync(Box::new(move || { invoke(); true }));
    jayess_timer_register(duration, repeating, callback, captures_failure)
}

fn jayess_timer_schedule_async(
    millis: f64, repeating: bool, start: impl Fn() -> JayessTimerFuture + 'static, run: JayessRunTimer,
    captures_failure: Option<JayessTimerFailure>,
) -> JayessTimerToken {
    let duration = jayess_timer_duration(millis, repeating);
    jayess_timer_register(duration, repeating, JayessTimerCallback::Async { start: Box::new(start), run }, captures_failure)
}

fn jayess_timer_dispatch_before(limit: Option<std::time::Instant>) -> bool {
    let Some(((deadline, _), job)) = jayess_timer_take_before(limit) else { return false; };
    std::thread::sleep(deadline.saturating_duration_since(std::time::Instant::now()));
    let result = jayess_timer_protect(&job.token, || {
        match &job.callback {
            JayessTimerCallback::Sync(invoke) => invoke(),
            JayessTimerCallback::Async { start, run } => run(start()),
        }
    });
    jayess_timer_settle(job, result, false);
    true
}

fn jayess_timer_run_next() -> bool {
    if let Some((_, active)) = jayess_timer_take_oldest_active() {
        let JayessActiveTimer { job, future, run } = active;
        let result = jayess_timer_protect(&job.token, || run(future));
        jayess_timer_settle(job, result, false);
        return true;
    }
    jayess_timer_dispatch_before(None)
}

fn jayess_timer_sleep_until(deadline: std::time::Instant) {
    while jayess_timer_dispatch_before(Some(deadline)) {}
    std::thread::sleep(deadline.saturating_duration_since(std::time::Instant::now()));
}
`;
