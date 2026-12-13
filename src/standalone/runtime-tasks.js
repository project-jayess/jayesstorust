export function runtime_tasks() {
  return `
type TaskFuture = std::pin::Pin<Box<dyn std::future::Future<Output = V>>>;

enum TaskWork {
    Local(TaskFuture),
    Scheduled(Instant, Result<V, V>),
    Worker(AsyncWorker),
}

struct DeferredTask {
    captures: Vec<Capture>,
    work: TaskWork,
}

#[derive(Clone)]
pub struct Task(Rc<RefCell<Option<DeferredTask>>>);

impl Task {
    pub fn equal(&self, other: &Self) -> bool { Rc::ptr_eq(&self.0, &other.0) }

    fn check_active(&self, operation: &str) {
        if self.0.borrow().is_none() { fault(&format!("{operation}: task already consumed")); }
    }

    fn take(&self, operation: &str) -> TaskWork {
        let pending = self.0.borrow_mut().take().unwrap_or_else(|| fault(&format!("{operation}: task already consumed")));
        for capture in &pending.captures { observe_capture(capture); }
        pending.work
    }
}

impl V {
    pub fn task(captures: Vec<Capture>, body: impl std::future::Future<Output = Self> + 'static) -> Self {
        Self::deferred(captures, TaskWork::Local(Box::pin(body)))
    }

    fn scheduled(when: Instant, outcome: Result<Self, Self>) -> Self {
        let value = outcome.as_ref().unwrap_or_else(|reason| reason).clone();
        Self::deferred(vec![Capture::Value(value)], TaskWork::Scheduled(when, outcome))
    }

    fn deferred(captures: Vec<Capture>, work: TaskWork) -> Self {
        Self::Task(Task(Rc::new(RefCell::new(Some(DeferredTask { captures, work }))))).observed()
    }
}

fn captured_task<F: std::future::Future<Output = V> + 'static>(
    values: Vec<V>, body: impl FnOnce(Vec<V>) -> F + 'static,
) -> V {
    let captures = values.iter().cloned().map(Capture::Value).collect();
    V::task(captures, async move { body(values).await })
}

fn task_handle<'a>(value: &'a V, operation: &str) -> &'a Task {
    let V::Task(task) = value else { fault(&format!("{operation}: expected a task")); };
    task
}

pub async fn await_task(value: V, operation: &str) -> V {
    let work = task_handle(&value, operation).take(operation);
    drop(value);
    match work {
        TaskWork::Local(body) => body.await,
        TaskWork::Worker(worker) => await_worker(worker, None, None).await,
        TaskWork::Scheduled(when, outcome) => {
            wait_until(when).await;
            outcome.unwrap_or_else(|reason| raise(reason))
        }
    }
}

pub fn async_waitSync(args: Vec<V>) -> V { drive_task(await_task(arg(&args, 0), "waitSync")) }

pub fn async_resolved(args: Vec<V>) -> V {
    V::scheduled(Instant::now(), Ok(arg(&args, 0)))
}

pub fn async_isAsync(args: Vec<V>) -> V { V::Bool(matches!(args[0], V::Task(_))) }

pub fn async_rejected(args: Vec<V>) -> V {
    V::scheduled(Instant::now(), Err(arg(&args, 0)))
}

fn task_deadline(milliseconds: &V, operation: &str) -> Instant {
    let milliseconds = number(milliseconds);
    let delay = std::time::Duration::try_from_secs_f64(milliseconds / 1000.0);
    delay.ok().and_then(|delay| Instant::now().checked_add(delay))
        .filter(|_| milliseconds >= 0.0)
        .unwrap_or_else(|| fault(&format!("{operation}: expected a finite, nonnegative duration in range")))
}

pub fn async_sleep(args: Vec<V>) -> V {
    V::scheduled(task_deadline(&args[0], "sleep"), Ok(V::Null))
}

pub fn async_delay(args: Vec<V>) -> V {
    V::scheduled(task_deadline(&args[1], "delay"), Ok(arg(&args, 0)))
}

fn task_inputs(input: V, operation: &str) -> (Vec<V>, bool) {
    let (tasks, sequence) = match input {
        V::Array(items, false) => (items.borrow().clone(), false),
        V::Sequence(items) => (items.as_ref().clone(), true),
        _ => fault(&format!("{operation}: expected a fixed array or immutable sequence")),
    };
    if tasks.iter().any(|task| !matches!(task, V::Task(_))) {
        fault(&format!("{operation}: expected a task in every slot"));
    }
    (tasks, sequence)
}
`;
}
