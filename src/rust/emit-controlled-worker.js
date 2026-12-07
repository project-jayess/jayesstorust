export function emitControlledWorker(body, { token, limit, fail, timeoutMessage }) {
  const check = token ? `if let Some(reason) = ${token}.get() { ${fail("reason")} }` : "";
  const expired = fail(JSON.stringify(timeoutMessage));
  return `{
    ${check}
    let (send, receive) = std::sync::mpsc::sync_channel(1);
    let started = std::time::Instant::now();
    let worker = std::thread::Builder::new().spawn(move || {
      let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(move || ${body}));
      let _ = send.send(result);
    }).unwrap_or_else(|error| { ${fail("error")} });
    loop {
      ${check}
      let poll = std::time::Duration::from_millis(5);
      let wait = if ${limit} == 0.0 { poll } else {
        let remaining = std::time::Duration::from_millis(${limit} as u64).saturating_sub(started.elapsed());
        if remaining.is_zero() { ${expired} }
        poll.min(remaining)
      };
      match receive.recv_timeout(wait) {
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
