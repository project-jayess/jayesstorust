export const cancellationWaitRuntime = `
fn jayess_wait_for_cancellation(token: &JayessCancellation, deadline: Option<std::time::Instant>) -> Option<&str> {
    loop {
        if let Some(reason) = token.reason_before(deadline) {
            return Some(reason);
        }
        let now = std::time::Instant::now();
        let due_before = deadline.map_or(now, |deadline| now.min(deadline));
        if jayess_timer_dispatch_before(Some(due_before)) {
            continue;
        }
        if deadline.is_some_and(|deadline| now >= deadline) {
            return token.final_reason(deadline);
        }
        token.wait_until(jayess_timer_next_deadline().into_iter().chain(deadline).min());
    }
}
`;
