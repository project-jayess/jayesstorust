export const expressDeadlines = `
const EXPRESS_HANDLER_TIMEOUT: f64 = 30_000.0;
const EXPRESS_SHUTDOWN_TIMEOUT: f64 = 5_000.0;
const EXPRESS_HEADER_TIMEOUT: f64 = 10_000.0;
const EXPRESS_BODY_TIMEOUT: f64 = 30_000.0;

fn express_duration(value: f64) -> Option<std::time::Duration> {
    (value.fract() == 0.0 && (0.0..=u32::MAX as f64).contains(&value)).then(|| std::time::Duration::from_millis(value as u64))
}

#[derive(Clone)]
struct ExpressShutdown {
    timeout: std::time::Duration,
    deadline: std::rc::Rc<std::cell::Cell<Option<std::time::Instant>>>,
}

impl ExpressShutdown {
    fn new(timeout: std::time::Duration) -> Self { Self { timeout, deadline: Default::default() } }

    fn begin(&self) {
        if self.deadline.get().is_none() { self.deadline.set(Some(std::time::Instant::now() + self.timeout)); }
    }
}

async fn express_until<F: std::future::Future>(future: F, deadline: impl Fn() -> Option<std::time::Instant>,
    suspend: impl Fn(std::time::Instant)) -> Option<F::Output> {
    use std::task::Poll;
    let mut future = std::pin::pin!(future);
    std::future::poll_fn(|context| {
        if deadline().is_some_and(|time| time <= std::time::Instant::now()) { return Poll::Ready(None); }
        if let Poll::Ready(result) = future.as_mut().poll(context) { return Poll::Ready(Some(result)); }
        if let Some(time) = deadline() { suspend(time); }
        Poll::Pending
    }).await
}

async fn express_live_handler<F: std::future::Future<Output = ()>>(future: F, timeout: std::time::Duration,
    reply: &mut ExpressReplySender, suspend: impl Fn(std::time::Instant)) -> Option<bool> {
    let deadline = (!timeout.is_zero()).then(|| std::time::Instant::now() + timeout);
    jayess_http_connected(express_until(future, || deadline, suspend), |context| reply.poll_closed(context).is_ready())
        .await.map(|result| result.is_some())
}
`;
