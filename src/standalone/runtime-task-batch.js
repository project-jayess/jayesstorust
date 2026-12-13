export function runtime_task_batch() {
  return `
async fn settlement(task: V, operation: &str) -> V {
    let result = jayess_catch_future(await_task(task, operation)).await;
    let (status, value, reason) = match task_outcome(result) {
        Ok(value) => ("fulfilled", value, V::Null),
        Err(reason) => ("rejected", V::Null, reason),
    };
    V::record(vec![("status", V::text(status)), ("value", value), ("reason", reason)])
}

struct SettlingTask {
    pending: Option<TaskFuture>,
    result: V,
}

async fn settle_concurrently(tasks: Vec<V>) -> Vec<V> {
    let mut tasks: Vec<_> = tasks.into_iter().map(|task| SettlingTask {
        pending: Some(Box::pin(settlement(task, "allSettledConcurrent"))),
        result: V::Null,
    }).collect();
    std::future::poll_fn(|context| {
        let mut waiting = false;
        for task in &mut tasks {
            let Some(pending) = task.pending.as_mut() else { continue; };
            match pending.as_mut().poll(context) {
                Poll::Ready(result) => {
                    task.pending = None;
                    task.result = result;
                }
                Poll::Pending => waiting = true,
            }
        }
        if waiting { Poll::Pending }
        else { Poll::Ready(tasks.drain(..).map(|task| task.result).collect()) }
    }).await
}

enum BatchMode {
    Values,
    Settled,
    Concurrent,
}

fn task_batch(input: V, mode: BatchMode, operation: &'static str) -> V {
    let (tasks, sequence) = task_inputs(input, operation);
    captured_task(tasks, move |tasks| async move {
        let values = if matches!(mode, BatchMode::Concurrent) {
            settle_concurrently(tasks).await
        } else {
            let mut values = Vec::with_capacity(tasks.len());
            for task in tasks {
                let value = if matches!(mode, BatchMode::Values) {
                    await_task(task, operation).await
                } else {
                    settlement(task, operation).await
                };
                values.push(value);
            }
            values
        };
        if sequence { V::sequence(values) } else { V::array(values) }
    })
}

pub fn async_all(args: Vec<V>) -> V { task_batch(arg(&args, 0), BatchMode::Values, "all") }
pub fn async_allSettled(args: Vec<V>) -> V { task_batch(arg(&args, 0), BatchMode::Settled, "allSettled") }
pub fn async_allSettledConcurrent(args: Vec<V>) -> V {
    task_batch(arg(&args, 0), BatchMode::Concurrent, "allSettledConcurrent")
}
`;
}
