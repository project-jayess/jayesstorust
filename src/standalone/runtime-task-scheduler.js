export function runtime_task_scheduler() {
  return `
use std::sync::{mpsc, Arc};
use std::task::{Context, Poll, Wake, Waker};
use std::time::Instant;

#[derive(Default)]
struct TaskWaitPlan {
    deadline: Option<Instant>,
    tokens: Vec<JayessControlToken>,
}

std::thread_local! {
    static TASK_WAIT: RefCell<Option<TaskWaitPlan>> = const { RefCell::new(None) };
}

// A synchronous call can drive another task while the current task is being polled.
struct TaskPollScope(Option<TaskWaitPlan>);

impl Drop for TaskPollScope {
    fn drop(&mut self) { TASK_WAIT.with(|active| active.replace(self.0.take())); }
}

struct TaskWake(JayessWakeSender);

impl Wake for TaskWake {
    fn wake(self: Arc<Self>) { self.wake_by_ref(); }
    fn wake_by_ref(self: &Arc<Self>) { let _ = self.0.send(()); }
}

fn drive_task<T>(future: impl std::future::Future<Output = T>) -> T {
    let (send, receive) = mpsc::channel();
    let send = Arc::new(send);
    let waker = Waker::from(Arc::new(TaskWake(send.clone())));
    let mut context = Context::from_waker(&waker);
    let mut future = std::pin::pin!(future);
    loop {
        let scope = TaskPollScope(TASK_WAIT.with(|active| active.replace(Some(TaskWaitPlan::default()))));
        poll_scheduler_sources(&mut context);
        let result = future.as_mut().poll(&mut context);
        let plan = TASK_WAIT.with(|active| active.take().expect("Missing task wait plan"));
        drop(scope);
        if let Poll::Ready(value) = result { return value; }
        let _registrations: Vec<_> = plan.tokens.iter().map(|token| token.listeners.subscribe(&send)).collect();
        if plan.tokens.iter().any(|token| token.get().is_some()) { continue; }
        if let Some(deadline) = plan.deadline {
            let _ = receive.recv_timeout(deadline.saturating_duration_since(Instant::now()));
        } else {
            let _ = receive.recv();
        }
    }
}

fn suspend_task(deadline: Option<Instant>, token: Option<&JayessControlToken>) {
    TASK_WAIT.with(|active| {
        let mut active = active.borrow_mut();
        let plan = active.as_mut().expect("Task poll must run under the local scheduler");
        plan.deadline = plan.deadline.into_iter().chain(deadline).min();
        plan.tokens.extend(token.cloned());
    });
}

async fn wait_until(deadline: Instant) {
    std::future::poll_fn(|context| {
        if dispatch_scheduler_source(context, Some(deadline), true) {
            context.waker().wake_by_ref();
            return Poll::Pending;
        }
        if deadline <= Instant::now() { return Poll::Ready(()); }
        suspend_task(Some(deadline), None);
        Poll::Pending
    }).await
}
`;
}
