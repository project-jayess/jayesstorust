export const runtimeTimerDispatch = `
fn timer_protect<T>(state: &TimerState, run: impl FnOnce() -> T) -> std::thread::Result<T> {
    state.running.set(true);
    let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(run));
    state.running.set(false);
    result
}

fn timer_failure(job: TimerJob, reason: V, propagate: bool) {
    if propagate && matches!(reason, V::Text(_)) {
        finish_timer(&job.state);
        raise(reason);
    }
    let checked = timer_protect(&job.state, || check_write(&job.token, &reason));
    let reason = match checked {
        Ok(()) => reason,
        Err(payload) => caught(payload).unwrap_or_else(|payload| {
            finish_timer(&job.state);
            std::panic::resume_unwind(payload)
        }),
    };
    *job.state.result.borrow_mut() = Err(reason);
    finish_timer(&job.state);
}

fn timer_settle(job: TimerJob, result: std::thread::Result<V>, propagate: bool) {
    if job.state.finished.get() { return; }
    let value = match result {
        Ok(value) if matches!(value, V::Null | V::Bool(_) | V::Number(_) | V::Text(_)) => value,
        Ok(_) => {
            timer_failure(job, V::text("Timer callbacks must return a scalar or null"), propagate);
            return;
        }
        Err(payload) => match caught(payload) {
            Ok(reason) => { timer_failure(job, reason, propagate); return; }
            Err(payload) => { finish_timer(&job.state); std::panic::resume_unwind(payload); }
        },
    };
    *job.state.result.borrow_mut() = Ok(value);
    if let Some(delay) = job.interval {
        if let Some(deadline) = Instant::now().checked_add(delay) {
            enqueue_timer(deadline, job);
            return;
        }
        timer_failure(job, V::text("timers: duration out of range"), propagate);
    } else {
        finish_timer(&job.state);
    }
}

fn start_timer(job: TimerJob, propagate: bool) -> Option<ActiveTimer> {
    let result = timer_protect(&job.state, || job.callback.invoke(job.arguments.clone()));
    match result {
        Ok(value @ V::Task(_)) if !job.state.finished.get() => {
            Some(ActiveTimer { job, future: Box::pin(await_task(value, "timers callback")) })
        }
        result => { timer_settle(job, result, propagate); None }
    }
}

fn poll_timer(active: &mut ActiveTimer, context: &mut Context<'_>) -> Poll<std::thread::Result<V>> {
    match timer_protect(&active.job.state, || active.future.as_mut().poll(context)) {
        Ok(result) => result.map(Ok),
        Err(payload) => Poll::Ready(Err(payload)),
    }
}

fn poll_active_timers(context: &mut Context<'_>) {
    let orders: Vec<_> = ACTIVE_TIMERS.with_borrow(|jobs| jobs.keys().copied().collect());
    for order in orders {
        let active = ACTIVE_TIMERS.with_borrow_mut(|jobs| jobs.remove(&order));
        let Some(mut active) = active else { continue; };
        match poll_timer(&mut active, context) {
            Poll::Ready(value) => timer_settle(active.job, value, false),
            Poll::Pending if !active.job.state.finished.get() => {
                ACTIVE_TIMERS.with_borrow_mut(|jobs| jobs.insert(order, active));
            }
            Poll::Pending => {}
        }
    }
}

fn dispatch_timer(_: &mut Context<'_>, limit: Option<Instant>, propagate: bool) -> bool {
    let Some(order) = next_timer(limit) else { return false; };
    if order.0 > Instant::now() {
        suspend_task(Some(order.0), None);
        return false;
    }
    let job = TIMERS.with_borrow_mut(|jobs| jobs.remove(&order)).expect("queued timer");
    if let Some(active) = start_timer(job, propagate) {
        ACTIVE_TIMERS.with_borrow_mut(|jobs| jobs.insert(order, active));
    }
    true
}

pub fn timers_runNext(_: Vec<V>) -> V {
    let active = ACTIVE_TIMERS.with_borrow_mut(|jobs| jobs.pop_first());
    let active = if let Some((_, active)) = active { Some(active) } else {
        let Some(((deadline, _), job)) = TIMERS.with_borrow_mut(|jobs| jobs.pop_first()) else {
            return V::Bool(run_idle_scheduler_source());
        };
        std::thread::sleep(deadline.saturating_duration_since(Instant::now()));
        start_timer(job, true)
    };
    if let Some(mut active) = active {
        drive_task(async move {
            let result = std::future::poll_fn(|context| poll_timer(&mut active, context)).await;
            timer_settle(active.job, result, true);
            V::Null
        });
    }
    V::Bool(true)
}
`;
