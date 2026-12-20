export function runtime_async_worker() {
  return `
type AsyncWorker = BackgroundResult<WorkerResult>;

pub fn async_spawn(args: Vec<V>) -> V {
    let (code, inputs) = worker_inputs(&args);
    worker_task(move || run_worker(code, inputs, true))
}

fn worker_task(run: impl FnOnce() -> WorkerResult + Send + 'static) -> V {
    let waiter = AsyncWorker::default();
    let sender = waiter.clone();
    start_worker(move || sender.finish(run()));
    V::deferred(vec![], TaskWork::Worker(waiter))
}

async fn await_worker(worker: AsyncWorker, deadline: Option<Instant>, token: Option<&JayessControlToken>) -> V {
    let outcome = worker.wait(deadline, token).await;
    worker_result(outcome).unwrap_or_else(|reason| raise(reason))
}
`;
}
