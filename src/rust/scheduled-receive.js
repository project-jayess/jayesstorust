export function scheduledReceiveRuntime(timers) {
  const timer = timers
    ? "jayess_timer_next_deadline().filter(|when| limit.map_or(true, |limit| *when < limit))"
    : "None";
  const dispatch = timers ? "|when| { jayess_timer_dispatch_before(Some(when)); }" : "|_| {}";
  return `
fn jayess_receive_scheduled<T>(
    receiver: &std::sync::mpsc::Receiver<T>,
    limit: Option<std::time::Instant>,
) -> Result<T, std::sync::mpsc::RecvTimeoutError> {
    jayess_receive_until(receiver, limit, ${dispatch})
}

fn jayess_receive_until<T>(
    receiver: &std::sync::mpsc::Receiver<T>,
    limit: Option<std::time::Instant>,
    dispatch: impl FnOnce(std::time::Instant),
) -> Result<T, std::sync::mpsc::RecvTimeoutError> {
    use std::sync::mpsc::RecvTimeoutError;
    let timer = ${timer};
    let Some(deadline) = timer.or(limit) else {
        return receiver.recv().map_err(|_| RecvTimeoutError::Disconnected);
    };
    let remaining = deadline.saturating_duration_since(std::time::Instant::now());
    let result = receiver.recv_timeout(remaining);
    if matches!(result, Err(RecvTimeoutError::Timeout)) {
        if let Some(when) = timer { dispatch(when); }
    }
    // Give the caller a chance to observe new outcomes after running a callback.
    result
}
`;
}
