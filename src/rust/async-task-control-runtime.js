import { emitThrow } from "./emit-exceptions.js";

export const asyncTaskControlRuntime = `
enum JayessTaskOutcome<'a> {
    Completed,
    Cancelled(&'a str),
    TimedOut,
}

fn jayess_task_outcome<'a>(
    readiness: &JayessTaskReadiness,
    deadline: Option<std::time::Instant>,
    token: Option<&'a JayessCancellation>,
) -> JayessTaskOutcome<'a> {
    use JayessTaskOutcome::*;
    let (notify, receiver) = std::sync::mpsc::channel();
    let notify = std::sync::Arc::new(notify);
    let _task_subscription = readiness.subscribe(&notify);
    let _cancellation_subscription = token.map(|token| token.listeners.subscribe(&notify));
    let wake_at = deadline.into_iter().chain(readiness.deadline()).min();
    loop {
        // Sample before reading both sources. Each source publishes its timestamp under its lock.
        let now = std::time::Instant::now();
        let cancelled = token.and_then(JayessCancellation::cancelled_at)
            .map(|(when, reason)| ((when, 0), Cancelled(reason)));
        let finished = readiness.completion().map(|(when, _)| ((when, 1), Completed));
        let expired = deadline.map(|when| ((when, 2), TimedOut));
        if let Some((_, outcome)) = [cancelled, finished, expired].into_iter().flatten()
            .filter(|((when, _), _)| *when <= now).min_by_key(|(key, _)| *key) {
            return outcome;
        }
        let _ = jayess_receive_scheduled(&receiver, wake_at);
    }
}

fn jayess_control_task<T: 'static>(
    task: std::rc::Rc<std::cell::RefCell<JayessTask<T>>>,
    deadline: Option<std::time::Instant>,
    token: Option<&JayessCancellation>,
    operation: &str,
) -> T {
    let readiness = task.borrow().selectable_readiness(operation);
    let settle = task.borrow_mut().take_for_settlement().expect("validated task");
    match jayess_task_outcome(&readiness, deadline, token) {
        JayessTaskOutcome::Completed => settle(),
        JayessTaskOutcome::Cancelled(reason) => { ${emitThrow("reason")} },
        JayessTaskOutcome::TimedOut => { ${emitThrow('"Jayess async operation timed out"')} },
    }
}
`;
