export const timerLocalDispatch = `
struct JayessActiveTimer {
    job: JayessTimerJob,
    future: JayessTimerFuture,
    run: JayessRunTimer,
}

thread_local! {
    static JAYESS_ACTIVE_TIMERS: std::cell::RefCell<std::collections::BTreeMap<JayessTimerOrder, JayessActiveTimer>> =
        Default::default();
}

fn jayess_timer_drop_active(token: &JayessTimerToken) {
    let active = JAYESS_ACTIVE_TIMERS.with(|timers| {
        let mut timers = timers.borrow_mut();
        let key = timers.keys().find(|(_, id)| *id == token.id).copied()?;
        timers.remove(&key)
    });
    drop(active);
}

fn jayess_timer_take_oldest_active() -> Option<(JayessTimerOrder, JayessActiveTimer)> {
    JAYESS_ACTIVE_TIMERS.with(|timers| timers.borrow_mut().pop_first())
}

fn jayess_timer_start_local(limit: std::time::Instant) -> bool {
    let Some((order, job)) = jayess_timer_take_before(Some(limit)) else { return false; };
    match &job.callback {
        JayessTimerCallback::Sync(invoke) => {
            let result = jayess_timer_protect(&job.token, invoke);
            jayess_timer_settle(job, result, false);
        }
        JayessTimerCallback::Async { start, run } => {
            let run = *run;
            match jayess_timer_protect(&job.token, start) {
                Ok(future) if !job.token.finished.get() => jayess_timer_keep_active(order, JayessActiveTimer { job, future, run }),
                Ok(_) => {}
                Err(payload) => jayess_timer_settle(job, Err(payload), true),
            }
        }
    }
    true
}

fn jayess_timer_poll_active(context: &mut std::task::Context<'_>) {
    use std::task::Poll;
    let orders: Vec<_> = JAYESS_ACTIVE_TIMERS.with(|timers| timers.borrow().keys().copied().collect());
    for order in orders {
        let active = JAYESS_ACTIVE_TIMERS.with(|timers| timers.borrow_mut().remove(&order));
        let Some(mut active) = active else { continue; };
        // A callback can schedule or clear timers while it runs.
        match jayess_timer_protect(&active.job.token, || active.future.as_mut().poll(context)) {
            Ok(Poll::Ready(keep)) => jayess_timer_settle(active.job, Ok(keep), true),
            Ok(Poll::Pending) if !active.job.token.finished.get() => jayess_timer_keep_active(order, active),
            Ok(Poll::Pending) => {}
            Err(payload) => jayess_timer_settle(active.job, Err(payload), true),
        }
    }
}

fn jayess_timer_keep_active(order: JayessTimerOrder, active: JayessActiveTimer) {
    JAYESS_ACTIVE_TIMERS.with(|timers| timers.borrow_mut().insert(order, active));
}
`;
