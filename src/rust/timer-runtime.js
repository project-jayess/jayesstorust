import { exceptionMessage } from "./exception-payload.js";

export const timerRuntime = `
struct JayessTimerJob {
    token: JayessTimerToken,
    interval: Option<std::time::Duration>,
    callback: JayessTimerCallback,
    captures_failure: Option<JayessTimerFailure>,
}

type JayessTimerFailure = fn(&(dyn std::any::Any + Send)) -> bool;
type JayessTimerOrder = (std::time::Instant, u64);
type JayessTimerQueue = std::collections::BTreeMap<JayessTimerOrder, JayessTimerJob>;

thread_local! {
    static JAYESS_TIMERS: std::cell::RefCell<JayessTimerQueue> = Default::default();
    static JAYESS_TIMER_ID: std::cell::Cell<u64> = const { std::cell::Cell::new(0) };
}

fn jayess_timer_error(message: &'static str) -> ! {
    std::panic::resume_unwind(Box::new(("jayess:throw", message.to_owned())));
}

fn jayess_timer_duration(millis: f64, repeating: bool) -> std::time::Duration {
    let Ok(duration) = std::time::Duration::try_from_secs_f64(millis / 1000.0) else {
        jayess_timer_error("timers: expected a finite nonnegative duration");
    };
    if millis < 0.0 {
        jayess_timer_error("timers: expected a finite nonnegative duration");
    }
    if repeating && duration.is_zero() {
        jayess_timer_error("timers.setInterval: expected a positive duration");
    }
    duration
}

fn jayess_timer_schedule_job(duration: std::time::Duration, repeating: bool, invoke: impl Fn() -> bool + 'static) -> JayessTimerToken {
    jayess_timer_register(duration, repeating, JayessTimerCallback::Sync(Box::new(invoke)), None)
}

fn jayess_timer_register(
    duration: std::time::Duration, repeating: bool, callback: JayessTimerCallback,
    captures_failure: Option<JayessTimerFailure>,
) -> JayessTimerToken {
    let id = JAYESS_TIMER_ID.with(|next| {
        let id = next.get();
        next.set(id.checked_add(1).expect("Jayess timer identifier exhausted"));
        id
    });
    let token = std::rc::Rc::new(JayessTimerState {
        id, finished: false.into(), running: false.into(), waiter: Default::default(), failure: Default::default(),
    });
    let job = JayessTimerJob { token: token.clone(), interval: repeating.then_some(duration), callback, captures_failure };
    jayess_timer_enqueue(job, duration);
    token
}

fn jayess_timer_enqueue(job: JayessTimerJob, delay: std::time::Duration) {
    let Some(deadline) = std::time::Instant::now().checked_add(delay) else {
        jayess_timer_finish(&job.token);
        jayess_timer_error("timers: duration out of range");
    };
    JAYESS_TIMERS.with(|queue| queue.borrow_mut().insert((deadline, job.token.id), job));
}

fn jayess_timer_clear(token: &JayessTimerToken) {
    JAYESS_TIMERS.with(|queue| queue.borrow_mut().retain(|(_, id), _| *id != token.id));
    jayess_timer_drop_active(token);
    jayess_timer_finish(token);
}

fn jayess_timer_finish(token: &JayessTimerToken) {
    token.finished.set(true);
    let waiter = token.waiter.borrow_mut().take();
    if let Some(waiter) = waiter { waiter.wake(); }
}

fn jayess_timer_next_deadline() -> Option<std::time::Instant> {
    JAYESS_TIMERS.with(|queue| queue.borrow().first_key_value().map(|((deadline, _), _)| *deadline))
}

fn jayess_timer_take_before(limit: Option<std::time::Instant>) -> Option<(JayessTimerOrder, JayessTimerJob)> {
    JAYESS_TIMERS.with(|queue| {
        let mut queue = queue.borrow_mut();
        let (deadline, _) = queue.first_key_value()?.0;
        if limit.is_some_and(|limit| *deadline > limit) {
            return None;
        }
        queue.pop_first()
    })
}

fn jayess_timer_protect<T>(token: &JayessTimerToken, run: impl FnOnce() -> T) -> std::thread::Result<T> {
    token.running.set(true);
    let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(run));
    token.running.set(false);
    result
}

fn jayess_timer_settle(job: JayessTimerJob, result: std::thread::Result<bool>, cooperative: bool) {
    let keep = match result {
        Ok(keep) => keep,
        Err(payload) if job.captures_failure.is_some_and(|matches| matches(payload.as_ref()))
            || (cooperative && (${exceptionMessage("payload")}).is_some()) => {
            *job.token.failure.borrow_mut() = Some(payload);
            jayess_timer_finish(&job.token);
            return;
        }
        Err(payload) => {
            jayess_timer_finish(&job.token);
            std::panic::resume_unwind(payload);
        }
    };
    if let Some(delay) = job.interval.filter(|_| keep && !job.token.finished.get()) {
        jayess_timer_enqueue(job, delay);
    } else {
        jayess_timer_finish(&job.token);
    }
}

`;
