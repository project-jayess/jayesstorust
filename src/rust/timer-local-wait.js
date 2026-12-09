export const timerLocalWait = `
struct JayessTimerWaiter(JayessTimerToken);

impl Drop for JayessTimerWaiter {
    fn drop(&mut self) {
        *self.0.waiter.borrow_mut() = None;
    }
}

async fn jayess_timer_wait_local(token: JayessTimerToken) {
    use std::task::Poll;
    let waiting = JayessTimerWaiter(token);
    std::future::poll_fn(|context| {
        let token = &waiting.0;
        if token.finished.get() { return Poll::Ready(()); }
        if token.running.get() {
            jayess_timer_error("timers: cannot wait for completion from an active callback");
        }
        *token.waiter.borrow_mut() = Some(context.waker().clone());
        let now = std::time::Instant::now();
        if jayess_timer_start_local(now) {
            if token.finished.get() { return Poll::Ready(()); }
            // Let peer tasks run between timer callbacks.
            context.waker().wake_by_ref();
        } else {
            jayess_suspend_local(jayess_timer_next_deadline(), None);
        }
        Poll::Pending
    }).await;
    let failure = waiting.0.failure.borrow_mut().take();
    if let Some(payload) = failure { std::panic::resume_unwind(payload); }
}
`;
