export const cancellationWaitRuntime = `
async fn jayess_wait_for_cancellation(
    token: std::sync::Arc<JayessCancellation>,
    deadline: Option<std::time::Instant>,
) -> Option<std::rc::Rc<str>> {
    use std::task::Poll;
    std::future::poll_fn(|context| {
        if let Some(reason) = token.reason_before(deadline) {
            return Poll::Ready(Some(std::rc::Rc::from(reason)));
        }
        let now = std::time::Instant::now();
        let due_before = deadline.map_or(now, |deadline| now.min(deadline));
        if jayess_timer_start_local(due_before) {
            context.waker().wake_by_ref();
            return Poll::Pending;
        }
        if deadline.is_some_and(|deadline| now >= deadline) {
            return Poll::Ready(token.final_reason(deadline).map(std::rc::Rc::from));
        }
        jayess_suspend_local(deadline, Some(token.clone()));
        return Poll::Pending;
    }).await
}
`;
