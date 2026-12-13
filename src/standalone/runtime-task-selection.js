export function runtime_task_selection() {
  return `
type LocalOutcome = std::pin::Pin<Box<dyn std::future::Future<Output = std::thread::Result<V>>>>;

enum SelectableTask {
    Local(LocalOutcome),
    Scheduled(Instant, Result<V, V>),
    Worker(AsyncWorker),
}

fn claim_selection(inputs: Vec<V>, operation: &str) -> Vec<Option<SelectableTask>> {
    let mut seen = std::collections::HashSet::new();
    for input in &inputs {
        let task = task_handle(input, operation);
        task.check_active(operation);
        if !seen.insert(Rc::as_ptr(&task.0)) { fault(&format!("{operation} requires distinct tasks")); }
    }
    inputs.into_iter().map(|input| {
        let task = task_handle(&input, operation);
        Some(match task.take(operation) {
            TaskWork::Local(body) => SelectableTask::Local(Box::pin(jayess_catch_future(body))),
            TaskWork::Scheduled(when, outcome) => SelectableTask::Scheduled(when, outcome),
            TaskWork::Worker(worker) => SelectableTask::Worker(worker),
        })
    }).collect()
}

async fn next_selection(tasks: &mut [Option<SelectableTask>]) -> (usize, Result<V, V>) {
    std::future::poll_fn(|context| {
        let next = tasks.iter().enumerate().filter_map(|(index, task)| match task {
            Some(SelectableTask::Scheduled(when, _)) => Some((*when, index)),
            Some(SelectableTask::Worker(worker)) => worker.ready_at(context.waker()).map(|when| (when, index)),
            _ => None,
        }).min().filter(|(when, _)| *when <= Instant::now());
        if let Some((_, index)) = next {
            let outcome = match tasks[index].take() {
                Some(SelectableTask::Scheduled(_, outcome)) => outcome,
                Some(SelectableTask::Worker(worker)) => worker_result(worker.take()),
                _ => unreachable!("A ready task was selected"),
            };
            return Poll::Ready((index, outcome));
        }
        for (index, task) in tasks.iter_mut().enumerate() {
            match task {
                Some(SelectableTask::Local(body)) => {
                    if let Poll::Ready(outcome) = body.as_mut().poll(context) {
                        *task = None;
                        return Poll::Ready((index, task_outcome(outcome)));
                    }
                }
                Some(SelectableTask::Scheduled(when, _)) => suspend_task(Some(*when), None),
                Some(SelectableTask::Worker(_)) | None => {}
            }
        }
        Poll::Pending
    }).await
}

pub fn async_race(args: Vec<V>) -> V {
    let (inputs, _) = task_inputs(arg(&args, 0), "race");
    captured_task(inputs, |inputs| async move {
        if inputs.is_empty() { fault("race requires at least one task"); }
        let mut tasks = claim_selection(inputs, "race");
        let (_, outcome) = next_selection(&mut tasks).await;
        drop(tasks);
        outcome.unwrap_or_else(|reason| raise(reason))
    })
}

pub fn async_any(args: Vec<V>) -> V {
    let (inputs, _) = task_inputs(arg(&args, 0), "any");
    captured_task(inputs, |inputs| async move {
        let mut tasks = claim_selection(inputs, "any");
        let mut reasons = vec![V::Null; tasks.len()];
        for _ in 0..tasks.len() {
            let (index, outcome) = next_selection(&mut tasks).await;
            match outcome {
                Ok(value) => return value,
                Err(reason) => reasons[index] = reason,
            }
        }
        raise(V::sequence(reasons))
    })
}
`;
}
