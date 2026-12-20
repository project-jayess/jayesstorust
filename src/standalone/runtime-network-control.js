import { join } from "jayess:array";
import { tcpAddressCheck, tcpTimeoutCheck } from "../rust/tcp-runtime.js";

export function runtimeNetworkControl() {
  return join([tcpAddressCheck, tcpTimeoutCheck, `
const NETWORK_POLL_INTERVAL: std::time::Duration = std::time::Duration::from_millis(5);

fn network_cutoff(outcome: JayessTaskOutcome<'_>, operation: &str, timeout: &str) -> ! {
    let reason = match outcome {
        JayessTaskOutcome::Cancelled(reason) => reason,
        JayessTaskOutcome::TimedOut => timeout,
        JayessTaskOutcome::Completed => unreachable!("expected a network stop"),
    };
    fault(&format!("{operation}: {reason}"))
}

fn network_limit(configured: f64, explicit: Option<&V>, operation: &str) -> Option<std::time::Duration> {
    let timeout = io_result(tcp_timeout(configured), operation);
    let explicit = explicit.map(|limit| io_result(tcp_timeout(number(limit)), operation));
    explicit.into_iter().chain((!timeout.is_zero()).then_some(timeout)).min()
}

fn network_deadline(limit: Option<std::time::Duration>, operation: &str) -> Option<Instant> {
    limit.map(|limit| Instant::now().checked_add(limit)
        .unwrap_or_else(|| fault(&format!("{operation}: timeout out of range"))))
}

fn socket_pending(error: &io::Error) -> bool {
    matches!(error.kind(), io::ErrorKind::WouldBlock | io::ErrorKind::Interrupted)
}

async fn poll_network<T>(operation: &str, token: Option<&JayessControlToken>, mut run: impl FnMut() -> io::Result<T>) -> T {
    std::future::poll_fn(|context| {
        if let Some(reason) = token.and_then(|token| token.get()) { fault(&format!("{operation}: {reason}")); }
        match run() {
            Err(error) if socket_pending(&error) => {
                if dispatch_scheduler_source(context, None, true) { context.waker().wake_by_ref(); }
                suspend_task(Some(Instant::now() + NETWORK_POLL_INTERVAL), token);
                Poll::Pending
            }
            result => Poll::Ready(io_result(result, operation)),
        }
    }).await
}
`], "");
}
