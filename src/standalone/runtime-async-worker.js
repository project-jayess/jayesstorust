export function runtime_async_worker() {
  return `
#[derive(Default)]
struct WorkerReadiness {
    outcome: Option<(Instant, WorkerResult)>,
    wake: Option<Waker>,
}

#[derive(Default, Clone)]
struct AsyncWorker(Arc<std::sync::Mutex<WorkerReadiness>>);

impl AsyncWorker {
    fn finish(&self, result: WorkerResult) {
        let wake = {
            let mut state = self.0.lock().expect("worker state");
            state.outcome = Some((Instant::now(), result));
            state.wake.take()
        };
        if let Some(wake) = wake { wake.wake(); }
    }

    fn ready_at(&self, wake: &Waker) -> Option<Instant> {
        let mut state = self.0.lock().expect("worker state");
        if let Some((when, _)) = &state.outcome { return Some(*when); }
        state.wake = Some(wake.clone());
        None
    }

    fn take(&self) -> WorkerResult {
        self.0.lock().expect("worker state").outcome.take().expect("worker outcome").1
    }
}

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
    let outcome = std::future::poll_fn(|context| {
        let ready = worker.ready_at(context.waker());
        if let Some(outcome) = jayess_task_outcome(Instant::now(), ready, deadline, token) {
            check_cutoff(outcome);
            return Poll::Ready(worker.take());
        }
        suspend_task(deadline, token);
        Poll::Pending
    }).await;
    worker_result(outcome).unwrap_or_else(|reason| raise(reason))
}
`;
}
