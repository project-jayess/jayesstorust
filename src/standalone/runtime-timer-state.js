export const runtimeTimerState = `
type TimerOrder = (Instant, u64);

struct TimerState {
    id: u64,
    running: Cell<bool>,
    finished: Cell<bool>,
    result: RefCell<Result<V, V>>,
    waiter: RefCell<Option<Waker>>,
}

impl NativeOwner for TimerState {
    fn enqueue_owners(&self, pending: &mut Vec<Owner>) {
        let result = self.result.borrow();
        pending.extend(result.as_ref().unwrap_or_else(|reason| reason).owner());
    }
}

struct TimerJob {
    token: V,
    state: Rc<TimerState>,
    callback: Callable,
    arguments: Vec<V>,
    interval: Option<std::time::Duration>,
}

struct ActiveTimer {
    job: TimerJob,
    future: TaskFuture,
}

std::thread_local! {
    static TIMER_ID: Cell<u64> = const { Cell::new(0) };
    static TIMERS: RefCell<BTreeMap<TimerOrder, TimerJob>> = const { RefCell::new(BTreeMap::new()) };
    static ACTIVE_TIMERS: RefCell<BTreeMap<TimerOrder, ActiveTimer>> = const { RefCell::new(BTreeMap::new()) };
}

fn timer_state(token: &V) -> Rc<TimerState> { native_payload(token, "timerToken") }

fn timer_id() -> u64 {
    TIMER_ID.with(|next| {
        let id = next.get();
        next.set(id.checked_add(1).expect("timer identifier exhausted"));
        id
    })
}

fn enqueue_timer(deadline: Instant, job: TimerJob) {
    TIMERS.with_borrow_mut(|jobs| jobs.insert((deadline, job.state.id), job));
}

fn finish_timer(state: &TimerState) {
    state.finished.set(true);
    let wake = state.waiter.borrow_mut().take();
    if let Some(wake) = wake { wake.wake(); }
}

fn clear_timer(state: &TimerState) {
    TIMERS.with_borrow_mut(|jobs| jobs.retain(|(_, id), _| *id != state.id));
    let active = ACTIVE_TIMERS.with_borrow_mut(|jobs| {
        let key = jobs.keys().find(|(_, id)| *id == state.id).copied()?;
        jobs.remove(&key)
    });
    drop(active);
    finish_timer(state);
}

fn next_timer(limit: Option<Instant>) -> Option<TimerOrder> {
    TIMERS.with_borrow(|jobs| jobs.first_key_value().map(|(order, _)| *order))
        .filter(|(deadline, _)| limit.is_none_or(|limit| *deadline <= limit))
}

struct TimerWaiter(Rc<TimerState>);

impl Drop for TimerWaiter {
    fn drop(&mut self) { self.0.waiter.borrow_mut().take(); }
}

async fn wait_timer(state: Rc<TimerState>) -> V {
    let waiter = TimerWaiter(state);
    std::future::poll_fn(|context| {
        let state = &waiter.0;
        if state.finished.get() { return Poll::Ready(()); }
        if state.running.get() { fault("timers: cannot wait for completion from an active callback"); }
        *state.waiter.borrow_mut() = Some(context.waker().clone());
        if dispatch_timer(context, None, false) { context.waker().wake_by_ref(); }
        Poll::Pending
    }).await;
    let result = waiter.0.result.borrow().clone();
    result.unwrap_or_else(|reason| raise(reason))
}
`;
