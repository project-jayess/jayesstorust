export function runtimeSchedulerSources() {
  return `
#[derive(Clone, Copy)]
struct SchedulerSource {
    name: &'static str,
    poll_active: fn(&mut Context<'_>),
    dispatch: fn(&mut Context<'_>, Option<Instant>, bool) -> bool,
    run_idle: Option<fn() -> bool>,
}

std::thread_local! {
    static SCHEDULER_SOURCES: RefCell<Vec<SchedulerSource>> = const { RefCell::new(Vec::new()) };
}

fn register_scheduler_source(source: SchedulerSource) {
    SCHEDULER_SOURCES.with_borrow_mut(|sources| {
        if !sources.iter().any(|item| item.name == source.name) { sources.push(source); }
    });
}

fn poll_scheduler_sources(context: &mut Context<'_>) {
    for source in SCHEDULER_SOURCES.with_borrow(Clone::clone) { (source.poll_active)(context); }
}

fn dispatch_scheduler_source(context: &mut Context<'_>, limit: Option<Instant>, propagate_sync_failure: bool) -> bool {
    let sources = SCHEDULER_SOURCES.with_borrow(Clone::clone);
    sources.into_iter().any(|source| (source.dispatch)(context, limit, propagate_sync_failure))
}

fn run_idle_scheduler_source() -> bool {
    let sources = SCHEDULER_SOURCES.with_borrow(Clone::clone);
    sources.into_iter().filter_map(|source| source.run_idle).any(|run| run())
}
`;
}
