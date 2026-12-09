export const localJoinRuntime = `
pub(crate) async fn jayess_join_local<T>(jobs: Vec<JayessFuture<'_, T>>) -> Vec<T> {
    use std::task::Poll;
    let mut slots: Vec<_> = jobs.into_iter().map(|job| (Some(job), None)).collect();
    std::future::poll_fn(|context| {
        let mut pending = false;
        for (job, value) in &mut slots {
            let Some(active) = job else { continue; };
            match active.as_mut().poll(context) {
                Poll::Ready(result) => {
                    *value = Some(result);
                    *job = None;
                }
                Poll::Pending => pending = true,
            }
        }
        if pending { return Poll::Pending; }
        Poll::Ready(slots.iter_mut().map(|(_, value)| value.take().expect("Jayess batch slot did not settle")).collect())
    }).await
}
`;
