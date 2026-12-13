export function runtime_thread() {
  return `
#[derive(Clone)]
pub struct ThreadHandle(Rc<RefCell<Option<WorkerHandle>>>);

impl ThreadHandle {
    fn equal(&self, other: &Self) -> bool { Rc::ptr_eq(&self.0, &other.0) }
}

fn spawn_thread(code: NamedCode, inputs: Vec<WorkerValue>) -> V {
    let handle = start_worker(move || run_worker(code, inputs, false));
    V::Thread(ThreadHandle(Rc::new(RefCell::new(Some(handle)))))
}

pub fn thread_spawn(args: Vec<V>) -> V {
    let (code, inputs) = worker_inputs(&args);
    spawn_thread(code, inputs)
}

fn join_worker(value: &V) -> WorkerResult {
    let V::Thread(handle) = value else { fault("Expected a thread handle"); };
    let handle = handle.0.borrow_mut().take().unwrap_or_else(|| fault("Thread already joined"));
    handle.join().unwrap_or_else(|payload| Err(WorkerError::Panicked(payload)))
}

pub fn thread_join(args: Vec<V>) -> V {
    worker_result(join_worker(&args[0])).unwrap_or_else(|reason| raise(reason))
}

pub fn thread_joinResult(args: Vec<V>) -> V {
    let result = match join_worker(&args[0]) {
        Err(WorkerError::Panicked(payload)) => Err(V::text(describe_panic(payload))),
        outcome => worker_result(outcome),
    };
    let ok = result.is_ok();
    let (value, error) = match result {
        Ok(value) => (value, V::Null),
        Err(reason) => (V::Null, reason),
    };
    V::record(vec![("ok", V::Bool(ok)), ("value", value), ("error", error)])
}

pub fn thread_hardwareConcurrency(_: Vec<V>) -> V {
    V::Number(std::thread::available_parallelism().map_or(1, |value| value.get()) as f64)
}

pub fn thread_currentId(_: Vec<V>) -> V { V::text(format!("{:?}", std::thread::current().id())) }

fn whole_duration(value: &V, operation: &str) -> std::time::Duration {
    let delay = number(value);
    std::time::Duration::try_from_secs_f64(delay / 1000.0).ok()
        .filter(|_| delay.fract() == 0.0)
        .unwrap_or_else(|| fault(&format!("{operation} requires a nonnegative whole duration in range")))
}

pub fn thread_sleep(args: Vec<V>) -> V {
    std::thread::sleep(whole_duration(&args[0], "thread.sleep"));
    V::Null
}
`;
}
