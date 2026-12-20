import { join } from "jayess:array";
import { timerDurationRuntime } from "../rust/timer-duration-runtime.js";
import { runtimeTimerState } from "./runtime-timer-state.js";
import { runtimeTimerDispatch } from "./runtime-timer-dispatch.js";

export function runtimeTimers() {
  return join([timerDurationRuntime, runtimeTimerState, runtimeTimerDispatch, `
fn schedule_timer(args: Vec<V>, repeating: bool) -> V {
    let duration = timer_duration(number(&args[1]), repeating).unwrap_or_else(|message| fault(message));
    let deadline = Instant::now().checked_add(duration).unwrap_or_else(|| fault("timers: duration out of range"));
    let V::Callable(callback) = &args[0] else { fault("Expected a timer callback"); };
    let arguments = match args.get(2) {
        None => Vec::new(),
        Some(V::Array(values, false)) => values.borrow().clone(),
        _ => fault("Timer callback arguments require a fixed array"),
    };
    if !callback.accepts(arguments.len()) { fault("Timer callback parameters must match the argument array"); }
    let token = V::retained_native("timerToken", TimerState {
        id: timer_id(), running: Cell::new(false), finished: Cell::new(false),
        result: RefCell::new(Ok(V::Null)), waiter: RefCell::new(None),
    });
    let state = timer_state(&token);
    let done = captured_task(vec![token.clone()], |args| async move { wait_timer(timer_state(&args[0])).await });
    let job = TimerJob { token: token.clone(), state, callback: callback.clone(), arguments, interval: repeating.then_some(duration) };
    register_scheduler_source(SchedulerSource {
        name: "timers", poll_active: poll_active_timers, dispatch: dispatch_timer, run_idle: None,
    });
    enqueue_timer(deadline, job);
    V::record(vec![("done", done), ("token", token)])
}

pub fn timers_setTimeout(args: Vec<V>) -> V { schedule_timer(args, false) }
pub fn timers_setInterval(args: Vec<V>) -> V { schedule_timer(args, true) }

fn timers_clear(value: &V, operation: &str) -> V {
    let token = with_object_fields(value, |fields| {
        if !matches!(fields.get("done"), Some(V::Task(_))) {
            fault(&format!("{operation} requires a timer handle"));
        }
        fields.get("token").filter(|value| value_kind(value) == "timerToken").cloned()
            .unwrap_or_else(|| fault(&format!("{operation} requires a timer handle")))
    });
    clear_timer(&timer_state(&token));
    V::Null
}

pub fn timers_clearTimeout(args: Vec<V>) -> V { timers_clear(&args[0], "timers.clearTimeout") }
pub fn timers_clearInterval(args: Vec<V>) -> V { timers_clear(&args[0], "timers.clearInterval") }
pub fn timers_isTimerToken(args: Vec<V>) -> V { V::Bool(value_kind(&args[0]) == "timerToken") }
`], "");
}
