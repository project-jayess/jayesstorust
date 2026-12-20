export function runtime_task_controls() {
  return `
fn check_cutoff(outcome: JayessTaskOutcome<'_>) {
    match outcome {
        JayessTaskOutcome::Completed => {}
        JayessTaskOutcome::Cancelled(reason) => fault(reason),
        JayessTaskOutcome::TimedOut => fault("Jayess async operation timed out"),
    }
}

async fn control_work(work: TaskWork, deadline: Option<Instant>, token: Option<&JayessControlToken>) -> V {
    match work {
        TaskWork::Worker(worker) => await_worker(worker, deadline, token).await,
        TaskWork::Scheduled(when, outcome) => {
            std::future::poll_fn(|context| {
                let completed = if let Some(outcome) = jayess_task_outcome(Instant::now(), Some(when), deadline, token) {
                    check_cutoff(outcome);
                    true
                } else { false };
                if dispatch_scheduler_source(context, Some(deadline.map_or(when, |deadline| deadline.min(when))), true) {
                    context.waker().wake_by_ref();
                    return Poll::Pending;
                }
                if completed { return Poll::Ready(()); }
                suspend_task(Some(when), token);
                suspend_task(deadline, None);
                Poll::Pending
            }).await;
            outcome.unwrap_or_else(|reason| raise(reason))
        }
        TaskWork::Local(body) => {
            let mut body = std::pin::pin!(jayess_catch_future(body));
            let result = std::future::poll_fn(|context| {
                if let Some(outcome) = jayess_task_outcome(Instant::now(), None, deadline, token) {
                    check_cutoff(outcome);
                }
                if let Poll::Ready(result) = std::future::Future::poll(body.as_mut(), context) {
                    let now = Instant::now();
                    if let Some(outcome) = jayess_task_outcome(now, Some(now), deadline, token) { check_cutoff(outcome); }
                    return Poll::Ready(result);
                }
                suspend_task(deadline, token);
                Poll::Pending
            }).await;
            result.unwrap_or_else(|panic| std::panic::resume_unwind(panic))
        }
    }
}

fn controlled_task(task: V, deadline: Option<Instant>, token: Option<JayessControlToken>, operation: &'static str) -> V {
    task_handle(&task, operation);
    captured_task(vec![task], move |inputs| async move {
        let work = task_handle(&inputs[0], operation).take(operation);
        drop(inputs);
        control_work(work, deadline, token.as_ref()).await
    })
}

fn timeout_task(args: Vec<V>, operation: &'static str) -> V {
    let deadline = task_deadline(&args[1], operation);
    controlled_task(arg(&args, 0), Some(deadline), None, operation)
}

pub fn async_timeout(args: Vec<V>) -> V { timeout_task(args, "timeout") }
pub fn async_withTimeout(args: Vec<V>) -> V { timeout_task(args, "withTimeout") }

pub fn async_withCancellation(args: Vec<V>) -> V {
    let token = cancellation_token(&args[1], "withCancellation").clone();
    controlled_task(arg(&args, 0), None, Some(token), "withCancellation")
}

pub fn async_timeoutWithCancellation(args: Vec<V>) -> V {
    let deadline = task_deadline(&args[1], "timeoutWithCancellation");
    let token = cancellation_token(&args[2], "timeoutWithCancellation").clone();
    controlled_task(arg(&args, 0), Some(deadline), Some(token), "timeoutWithCancellation")
}

pub fn async_sleepWithCancellation(args: Vec<V>) -> V {
    let deadline = task_deadline(&args[0], "sleepWithCancellation");
    let token = cancellation_token(&args[1], "sleepWithCancellation").clone();
    V::task(vec![], async move {
        control_work(TaskWork::Scheduled(deadline, Ok(V::Null)), None, Some(&token)).await
    })
}
`;
}
