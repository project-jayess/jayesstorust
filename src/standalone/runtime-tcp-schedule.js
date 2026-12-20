export const runtimeTcpSchedule = `
struct ScheduledTcpCallback {
    server: Rc<TcpServer>,
    future: TaskFuture,
}

std::thread_local! {
    static TCP_SERVERS: RefCell<Vec<Weak<TcpServer>>> = const { RefCell::new(Vec::new()) };
    static ACTIVE_TCP: RefCell<BTreeMap<usize, ScheduledTcpCallback>> = const { RefCell::new(BTreeMap::new()) };
}

fn tcp_key(server: &Rc<TcpServer>) -> usize { Rc::as_ptr(server) as usize }

fn schedule_tcp_server(server: &Rc<TcpServer>) {
    TCP_SERVERS.with_borrow_mut(|servers| servers.push(Rc::downgrade(server)));
    register_scheduler_source(SchedulerSource {
        name: "TCP listeners", poll_active: poll_active_tcp,
        dispatch: dispatch_scheduled_tcp, run_idle: Some(run_scheduled_tcp),
    });
}

fn stop_tcp_schedule(server: &Rc<TcpServer>) {
    server.scheduled.set(false);
    let callback = ACTIVE_TCP.with_borrow_mut(|callbacks| callbacks.remove(&tcp_key(server)));
    drop(callback);
}

fn tcp_candidates() -> Vec<Rc<TcpServer>> {
    TCP_SERVERS.with_borrow_mut(|servers| {
        let mut candidates = Vec::new();
        servers.retain(|weak| {
            let Some(server) = weak.upgrade().filter(|server| server.scheduled.get()) else { return false; };
            if server.activity.get() == 0 { candidates.push(server); }
            true
        });
        candidates
    })
}

fn next_tcp_callback(candidates: Vec<Rc<TcpServer>>) -> Option<ScheduledTcpCallback> {
    for server in candidates {
        let socket = match accept_tcp(&server, "net.listen") {
            Ok(socket) => socket,
            Err(error) if socket_pending(&error) => continue,
            Err(error) => { stop_tcp_schedule(&server); fault(&format!("net.listen: {error}")); }
        };
        // Rotate runnable listeners so a busy endpoint cannot monopolize the queue.
        TCP_SERVERS.with_borrow_mut(|servers| {
            if let Some(index) = servers.iter().position(|weak| std::ptr::eq(weak.as_ptr(), Rc::as_ptr(&server))) {
                servers[index..].rotate_left(1);
            }
        });
        let active = TcpActivity::new(server.clone());
        let callback = tcp_callback(&server);
        let future = Box::pin(async move {
            let result = jayess_catch_future(invoke_tcp_callback(callback, socket)).await;
            result.unwrap_or_else(|error| {
                stop_tcp_schedule(&active.0);
                std::panic::resume_unwind(error)
            })
        });
        return Some(ScheduledTcpCallback { server, future });
    }
    None
}

fn poll_scheduled_tcp(mut callback: ScheduledTcpCallback, context: &mut Context<'_>) {
    if callback.future.as_mut().poll(context).is_pending() && callback.server.scheduled.get() {
        ACTIVE_TCP.with_borrow_mut(|jobs| jobs.insert(tcp_key(&callback.server), callback));
    }
}

fn poll_active_tcp(context: &mut Context<'_>) {
    let ids: Vec<_> = ACTIVE_TCP.with_borrow(|jobs| jobs.keys().copied().collect());
    for id in ids {
        if let Some(callback) = ACTIVE_TCP.with_borrow_mut(|jobs| jobs.remove(&id)) {
            poll_scheduled_tcp(callback, context);
        }
    }
}

fn dispatch_scheduled_tcp(context: &mut Context<'_>, limit: Option<Instant>, _: bool) -> bool {
    let candidates = tcp_candidates();
    if candidates.is_empty() || limit.is_some_and(|limit| limit <= Instant::now()) { return false; }
    if let Some(callback) = next_tcp_callback(candidates) {
        poll_scheduled_tcp(callback, context);
        return true;
    }
    suspend_task(Some(Instant::now() + NETWORK_POLL_INTERVAL), None);
    false
}

fn run_scheduled_tcp() -> bool {
    let pending = ACTIVE_TCP.with_borrow_mut(|jobs| jobs.pop_first()).map(|(_, callback)| callback);
    let callback = pending.or_else(|| next_tcp_callback(tcp_candidates()));
    if let Some(callback) = callback { drive_task(callback.future); return true; }
    false
}
`;
