export const runtimeTcpConnect = `
fn tcp_connection_timeout(args: &[V]) -> f64 {
    args.get(2).map_or(0.0, |options| {
        let V::Record(fields) = options else { fault("net.connect requires a fixed options record"); };
        let fields = fields.borrow();
        if fields.keys().any(|name| name != "timeoutMillis") { fault("Invalid TCP connection option"); }
        fields.get("timeoutMillis").map_or(0.0, number)
    })
}

fn tcp_connect_task(args: Vec<V>, timed: bool, cancellable: bool, operation: &'static str) -> V {
    captured_task(args, move |args| async move {
        let token = cancellable.then(|| cancellation_token(&args[if timed { 4 } else { 3 }], operation));
        if let Some(reason) = token.and_then(|token| token.get()) {
            network_cutoff(JayessTaskOutcome::Cancelled(reason), operation, "connection timed out");
        }
        let limit = network_limit(tcp_connection_timeout(&args), timed.then(|| &args[3]), operation);
        let deadline = network_deadline(limit, operation);
        if let Some(stopped) = jayess_task_outcome(Instant::now(), None, deadline, token) {
            network_cutoff(stopped, operation, "connection timed out");
        }
        let (host, port) = io_result(tcp_address(text(&args[0]), number(&args[1])), operation);
        let host = host.to_owned();
        let millis = limit.map_or(0.0, |limit| limit.as_millis() as f64);
        let result = io_result(BackgroundResult::start(move || tcp_connect((&host, port), millis)), operation);
        let socket = result.wait_controlled(deadline, token, timed || cancellable).await
            .unwrap_or_else(|stopped| network_cutoff(stopped, operation, "connection timed out"));
        io_result(socket.and_then(tcp_socket), operation)
    })
}

pub fn net_connect(args: Vec<V>) -> V { tcp_connect_task(args, false, false, "net.connect") }
pub fn net_connectWithCancellation(args: Vec<V>) -> V { tcp_connect_task(args, false, true, "net.connectWithCancellation") }
pub fn net_connectWithTimeout(args: Vec<V>) -> V { tcp_connect_task(args, true, false, "net.connectWithTimeout") }
pub fn net_connectWithTimeoutAndCancellation(args: Vec<V>) -> V {
    tcp_connect_task(args, true, true, "net.connectWithTimeoutAndCancellation")
}
`;
