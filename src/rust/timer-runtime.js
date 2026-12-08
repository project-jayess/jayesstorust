export const timerRuntime = `
struct JayessTimerJob {
    token: JayessTimerToken,
    interval: Option<std::time::Duration>,
    invoke: Box<dyn Fn() -> bool>,
}

type JayessTimerQueue = std::collections::BTreeMap<(std::time::Instant, u64), JayessTimerJob>;

thread_local! {
    static JAYESS_TIMERS: std::cell::RefCell<JayessTimerQueue> = Default::default();
    static JAYESS_TIMER_ID: std::cell::Cell<u64> = const { std::cell::Cell::new(0) };
}

fn jayess_timer_error(message: &'static str) -> ! {
    std::panic::resume_unwind(Box::new(("jayess:throw", message.to_owned())));
}

fn jayess_timer_schedule(millis: f64, repeating: bool, invoke: impl Fn() + 'static) -> JayessTimerToken {
    let Ok(duration) = std::time::Duration::try_from_secs_f64(millis / 1000.0) else {
        jayess_timer_error("timers: expected a finite nonnegative duration");
    };
    if millis < 0.0 {
        jayess_timer_error("timers: expected a finite nonnegative duration");
    }
    if repeating && duration.is_zero() {
        jayess_timer_error("timers.setInterval: expected a positive duration");
    }
    jayess_timer_schedule_job(duration, repeating, move || { invoke(); true })
}

fn jayess_timer_schedule_job(duration: std::time::Duration, repeating: bool, invoke: impl Fn() -> bool + 'static) -> JayessTimerToken {
    let id = JAYESS_TIMER_ID.with(|next| {
        let id = next.get();
        next.set(id.checked_add(1).expect("Jayess timer identifier exhausted"));
        id
    });
    let token = std::rc::Rc::new(JayessTimerState { id, finished: false.into(), running: false.into() });
    let job = JayessTimerJob { token: token.clone(), interval: repeating.then_some(duration), invoke: Box::new(invoke) };
    jayess_timer_enqueue(job, duration);
    token
}

fn jayess_timer_enqueue(job: JayessTimerJob, delay: std::time::Duration) {
    let Some(deadline) = std::time::Instant::now().checked_add(delay) else {
        job.token.finished.set(true);
        jayess_timer_error("timers: duration out of range");
    };
    JAYESS_TIMERS.with(|queue| queue.borrow_mut().insert((deadline, job.token.id), job));
}

fn jayess_timer_clear(token: &JayessTimerToken) {
    token.finished.set(true);
    JAYESS_TIMERS.with(|queue| queue.borrow_mut().retain(|(_, id), _| *id != token.id));
}

fn jayess_timer_run_next() -> bool {
    jayess_timer_dispatch_before(None)
}

fn jayess_timer_next_deadline() -> Option<std::time::Instant> {
    JAYESS_TIMERS.with(|queue| queue.borrow().first_key_value().map(|((deadline, _), _)| *deadline))
}

fn jayess_timer_dispatch_before(limit: Option<std::time::Instant>) -> bool {
    let selected = JAYESS_TIMERS.with(|queue| {
        let mut queue = queue.borrow_mut();
        let (deadline, _) = queue.first_key_value()?.0;
        if limit.is_some_and(|limit| *deadline > limit) {
            return None;
        }
        queue.pop_first()
    });
    let Some(((deadline, _), job)) = selected else {
        return false;
    };
    std::thread::sleep(deadline.saturating_duration_since(std::time::Instant::now()));
    job.token.running.set(true);
    let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| (job.invoke)()));
    job.token.running.set(false);
    let keep = match result {
        Ok(keep) => keep,
        Err(payload) => {
            job.token.finished.set(true);
            std::panic::resume_unwind(payload);
        }
    };
    if let Some(delay) = job.interval.filter(|_| keep && !job.token.finished.get()) {
        jayess_timer_enqueue(job, delay);
    } else {
        job.token.finished.set(true);
    }
    true
}

fn jayess_timer_sleep_until(deadline: std::time::Instant) {
    while jayess_timer_dispatch_before(Some(deadline)) {}
    std::thread::sleep(deadline.saturating_duration_since(std::time::Instant::now()));
}

fn jayess_timer_wait(token: &JayessTimerToken) {
    while !token.finished.get() {
        if token.running.get() || !jayess_timer_run_next() {
            jayess_timer_error("timers: cannot wait for completion from an active callback");
        }
    }
}
`;
