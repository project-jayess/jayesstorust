export function emitHttpReceive(open, checked) {
  return `loop {
    let deadline = crate::jayess_timer_next_deadline();
    let request = {
      ${open}
      let incoming = match deadline {
        Some(when) => server.recv_timeout(when.saturating_duration_since(std::time::Instant::now())),
        None => server.recv().map(Some),
      };
      ${checked("incoming")}.map(|request| (request, callback.clone(), *max_body))
    };
    if let Some(request) = request { break request; }
    // The next iteration observes any listener closure performed by the callback.
    crate::jayess_timer_dispatch_before(deadline);
  }`;
}
