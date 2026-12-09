export function localSchedulerRuntime(timers) {
  const startTimers = timers ? `
        if let JayessTaskReadiness::At { when, dispatch: Some(_) } = readiness {
            if jayess_timer_start_local(now.min(*when)) {
                context.waker().wake_by_ref();
                return Poll::Pending;
            }
        }` : "";
  const pollTimers = timers ? "jayess_timer_poll_active(&mut context);" : "";
  const dispatch = timers ? "|when| { jayess_timer_start_local(when); }" : "|_| {}";
  return `
trait JayessLocalEvent {
    fn listeners(&self) -> &JayessWaitListeners;
    fn ready(&self) -> bool;
}

impl JayessLocalEvent for JayessWorkerReadiness {
    fn listeners(&self) -> &JayessWaitListeners { &self.listeners }
    fn ready(&self) -> bool { self.completion().is_some() }
}

#[derive(Default)]
struct JayessLocalWaitPlan {
    deadline: Option<std::time::Instant>,
    events: Vec<std::sync::Arc<dyn JayessLocalEvent>>,
}

thread_local! {
    static JAYESS_LOCAL_WAIT: std::cell::RefCell<Option<JayessLocalWaitPlan>> =
        const { std::cell::RefCell::new(None) };
}

// A synchronous callback can drive another task while a future is being polled.
struct JayessLocalPollScope(Option<JayessLocalWaitPlan>);

impl JayessLocalPollScope {
    fn enter() -> Self {
        Self(JAYESS_LOCAL_WAIT.with(|slot| slot.replace(Some(JayessLocalWaitPlan::default()))))
    }
}

impl Drop for JayessLocalPollScope {
    fn drop(&mut self) {
        JAYESS_LOCAL_WAIT.with(|slot| slot.replace(self.0.take()));
    }
}

fn jayess_suspend_local(
    deadline: Option<std::time::Instant>,
    event: Option<std::sync::Arc<dyn JayessLocalEvent>>,
) {
    JAYESS_LOCAL_WAIT.with(|slot| {
        let mut active = slot.borrow_mut();
        let plan = active.as_mut().expect("Jayess task polled outside its scheduler");
        plan.deadline = plan.deadline.into_iter().chain(deadline).min();
        plan.events.extend(event);
    });
}

async fn jayess_wait_local(readiness: &JayessTaskReadiness) {
    use std::task::Poll;
    std::future::poll_fn(|context| {
        let now = std::time::Instant::now();${startTimers}
        if readiness.completion().is_some_and(|(when, _)| when <= now) {
            return Poll::Ready(());
        }
        jayess_suspend_on_readiness(readiness);
        Poll::Pending
    }).await
}

fn jayess_suspend_on_readiness(readiness: &JayessTaskReadiness) {
    match readiness {
        JayessTaskReadiness::Worker(worker) => jayess_suspend_local(None, Some(worker.clone())),
        JayessTaskReadiness::At { when, .. } => jayess_suspend_local(Some(*when), None),
    }
}

struct JayessLocalWake(JayessWakeSender);

impl std::task::Wake for JayessLocalWake {
    fn wake(self: std::sync::Arc<Self>) {
        let _ = self.0.send(());
    }
}

fn jayess_run_local<T>(mut future: JayessFuture<'_, T>) -> T {
    let (send, receive) = std::sync::mpsc::channel();
    let send = std::sync::Arc::new(send);
    let waker = std::task::Waker::from(std::sync::Arc::new(JayessLocalWake(send.clone())));
    let mut context = std::task::Context::from_waker(&waker);
    loop {
        let scope = JayessLocalPollScope::enter();
        ${pollTimers}
        let result = future.as_mut().poll(&mut context);
        let plan = JAYESS_LOCAL_WAIT.with(|slot| slot.take().expect("Missing Jayess wait plan"));
        drop(scope);
        if let std::task::Poll::Ready(value) = result { return value; }

        let _subscriptions: Vec<_> = plan.events.iter().map(|event| event.listeners().subscribe(&send)).collect();
        // An event can become ready after polling and before registration.
        if plan.events.iter().any(|event| event.ready()) { continue; }
        let _ = jayess_receive_until(&receive, plan.deadline, ${dispatch});
    }
}
`;
}

export const localCancellationEvent = `
impl JayessLocalEvent for JayessCancellation {
    fn listeners(&self) -> &JayessWaitListeners { &self.listeners }
    fn ready(&self) -> bool { self.get().is_some() }
}
`;
