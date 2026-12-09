import { emitThrow } from "./emit-exceptions.js";

export const asyncTaskControlRuntime = `
type JayessControlToken = std::sync::Arc<JayessCancellation>;

enum JayessTaskOutcome<'a> {
    Completed,
    Cancelled(&'a str),
    TimedOut,
}

fn jayess_task_outcome<'a>(
    now: std::time::Instant,
    completed: Option<std::time::Instant>,
    deadline: Option<std::time::Instant>,
    token: Option<&'a JayessControlToken>,
) -> Option<JayessTaskOutcome<'a>> {
    use JayessTaskOutcome::*;
    let cancelled = token.and_then(|token| token.cancelled_at())
        .map(|(when, reason)| ((when, 0), Cancelled(reason)));
    let finished = completed.map(|when| ((when, 1), Completed));
    let expired = deadline.map(|when| ((when, 2), TimedOut));
    [cancelled, finished, expired].into_iter().flatten().filter(|((when, _), _)| *when <= now)
        .min_by_key(|(key, _)| *key).map(|(_, outcome)| outcome)
}

fn jayess_suspend_control(
    deadline: Option<std::time::Instant>,
    token: Option<&JayessControlToken>,
) {
    jayess_suspend_local(deadline, token.map(|token| token.clone() as std::sync::Arc<dyn JayessLocalEvent>));
}

fn jayess_check_control(outcome: JayessTaskOutcome<'_>) {
    match outcome {
        JayessTaskOutcome::Completed => {}
        JayessTaskOutcome::Cancelled(reason) => { ${emitThrow("reason")} }
        JayessTaskOutcome::TimedOut => { ${emitThrow('"Jayess async operation timed out"')} }
    }
}

async fn jayess_control_task<T: 'static>(
    task: std::rc::Rc<std::cell::RefCell<JayessTask<T>>>,
    deadline: Option<std::time::Instant>,
    token: Option<JayessControlToken>,
    operation: &str,
) -> T {
    use std::task::Poll;
    task.borrow().check_selectable(operation);
    let (work, readiness) = task.borrow_mut().take_selectable();
    let token = token.as_ref();
    match work {
        JayessTaskWork::Blocking(body) => {
            let readiness = readiness.expect("validated controlled task readiness");
            let outcome = std::future::poll_fn(|_| {
                // Sample both published events against the same clock reading.
                let now = std::time::Instant::now();
                let completed = readiness.completion().map(|(when, _)| when);
                if let Some(outcome) = jayess_task_outcome(now, completed, deadline, token) {
                    return Poll::Ready(outcome);
                }
                jayess_suspend_on_readiness(&readiness);
                jayess_suspend_control(deadline, token);
                Poll::Pending
            }).await;
            jayess_check_control(outcome);
            body()
        }
        JayessTaskWork::Local(future, _) => {
            let mut future = std::pin::pin!(jayess_catch_future(future));
            let result = std::future::poll_fn(|context| {
                let now = std::time::Instant::now();
                if let Some(outcome) = jayess_task_outcome(now, None, deadline, token) {
                    jayess_check_control(outcome);
                }
                if let Poll::Ready(result) = std::future::Future::poll(future.as_mut(), context) {
                    // A local completion is observable when its poll returns.
                    let now = std::time::Instant::now();
                    if let Some(outcome) = jayess_task_outcome(now, Some(now), deadline, token) {
                        jayess_check_control(outcome);
                    }
                    return Poll::Ready(result);
                }
                jayess_suspend_control(deadline, token);
                Poll::Pending
            }).await;
            match result {
                Ok(value) => value,
                Err(payload) => std::panic::resume_unwind(payload),
            }
        }
    }
}
`;
