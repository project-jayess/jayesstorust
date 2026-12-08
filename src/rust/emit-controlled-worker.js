export function emitControlledWorker(body, { token, limit, fail, timeoutMessage }) {
  const check = token ? `if let Some(reason) = ${token}.get() { ${fail("reason")} }` : "";
  const expired = fail(JSON.stringify(timeoutMessage));
  const nextCheck = token ? `{
        let poll = std::time::Duration::from_millis(5);
        Some(remaining.map_or(poll, |time| time.min(poll)))
      }` : "remaining";
  return `{
    ${check}
    let (send, receive) = std::sync::mpsc::sync_channel(1);
    let started = std::time::Instant::now();
    let timeout = (${limit} > 0.0).then(|| std::time::Duration::from_millis(${limit} as u64));
    let worker = std::thread::Builder::new().spawn(move || {
      let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(move || ${body}));
      let _ = send.send(result);
    }).unwrap_or_else(|error| { ${fail("error")} });
    loop {
      ${check}
      let now = std::time::Instant::now();
      let remaining = timeout.map(|time| time.saturating_sub(now.duration_since(started)));
      if remaining.is_some_and(|time| time.is_zero()) { ${expired} }
      let deadline = ${nextCheck}.and_then(|wait| now.checked_add(wait));
      match crate::jayess_receive_scheduled(&receive, deadline) {
        Ok(result) => {
          let _ = worker.join();
          ${check}
          break match result {
            Ok(value) => value,
            Err(error) => std::panic::resume_unwind(error),
          };
        }
        Err(std::sync::mpsc::RecvTimeoutError::Timeout) => continue,
        Err(std::sync::mpsc::RecvTimeoutError::Disconnected) => { ${fail('"background worker stopped"')} }
      }
    }
  }`;
}
