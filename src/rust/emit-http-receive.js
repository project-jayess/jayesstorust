export function emitHttpReceive(open, checked) {
  return `std::future::poll_fn(|_| {
    ${open}
    if let Some(request) = ${checked("server.try_recv()")} {
      return std::task::Poll::Ready((request, callback.clone(), *max_body));
    }
    // tiny_http queues incoming requests without exposing a readiness event.
    let retry = std::time::Instant::now() + std::time::Duration::from_millis(5);
    crate::jayess_suspend_local(Some(retry), None);
    std::task::Poll::Pending
  }).await`;
}
