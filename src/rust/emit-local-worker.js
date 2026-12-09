export function emitLocalWorker(body, { token, limit, fail, timeoutMessage }) {
  const check = token ? `if let Some(reason) = ${token}.get() { ${fail("reason")} }` : "";
  const deadline = limit
    ? `(${limit} > 0.0).then(|| std::time::Duration::from_millis(${limit} as u64))
        .and_then(|duration| std::time::Instant::now().checked_add(duration))`
    : "None";
  const expiry = limit ? `if deadline.is_some_and(|time| std::time::Instant::now() >= time) {
      ${fail(JSON.stringify(timeoutMessage))}
    }` : "";
  const watchCancellation = token ? `crate::jayess_suspend_local(None, Some(${token}.clone()));` : "";
  return `{
    ${check}
    let deadline = ${deadline};
    let worker = crate::JayessWorker::spawn(move || ${body}).unwrap_or_else(|error| { ${fail("error")} });
    std::future::poll_fn(|_| {
      use std::task::Poll;
      ${check}
      ${expiry}
      if worker.readiness.completion().is_some() { return Poll::Ready(()); }
      crate::jayess_suspend_local(deadline, Some(worker.readiness.clone()));
      ${watchCancellation}
      Poll::Pending
    }).await;
    let result = worker.join();
    ${check}
    result.unwrap_or_else(|payload| std::panic::resume_unwind(payload))
  }`;
}
