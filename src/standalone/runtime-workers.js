export function runtime_workers() {
  return `
enum WorkerError {
    Thrown(WorkerValue),
    Panicked(Payload),
}

type WorkerResult = Result<WorkerValue, WorkerError>;
type WorkerHandle = std::thread::JoinHandle<WorkerResult>;

fn worker_inputs(args: &[V]) -> (NamedCode, Vec<WorkerValue>) {
    let V::Callable(callable) = &args[0] else { fault("Expected a named Jayess worker function"); };
    let CallableBody::Named(code, _) = callable.body else { fault("Expected a named Jayess worker function"); };
    let V::Array(items, false) = &args[1] else { fault("Worker arguments require a fixed array"); };
    let items = items.borrow();
    if !callable.accepts(items.len()) { fault(&format!("Unsupported number of arguments to '{}'", callable.label)); }
    let copied = WorkerValue::copy_items(&items, true).unwrap_or_else(|message| fault(message));
    (code, copied)
}

fn transfer_error(message: &str) -> WorkerError {
    WorkerError::Thrown(WorkerValue::Text(message.to_owned()))
}

fn run_worker(code: NamedCode, inputs: Vec<WorkerValue>, background: bool) -> WorkerResult {
    let run = std::panic::AssertUnwindSafe(|| {
        let result = code(WorkerValue::restore_items(inputs));
        if background { drive_task(await_task(result, "async.spawn")) } else { result }
    });
    match std::panic::catch_unwind(run) {
        Ok(value) => WorkerValue::copy(&value, true).map_err(transfer_error),
        Err(payload) => match caught(payload) {
            Ok(value) => Err(WorkerValue::copy(&value, true).map_or_else(transfer_error, WorkerError::Thrown)),
            Err(payload) => Err(WorkerError::Panicked(payload)),
        }
    }
}

fn worker_result(outcome: WorkerResult) -> Result<V, V> {
    match outcome {
        Ok(value) => Ok(value.restore()),
        Err(WorkerError::Thrown(reason)) => Err(reason.restore()),
        Err(WorkerError::Panicked(payload)) => std::panic::resume_unwind(payload),
    }
}

fn start_worker<T: Send + 'static>(run: impl FnOnce() -> T + Send + 'static) -> std::thread::JoinHandle<T> {
    std::thread::Builder::new().spawn(run).unwrap_or_else(|error| fault(&format!("Cannot start worker: {error}")))
}
`;
}
