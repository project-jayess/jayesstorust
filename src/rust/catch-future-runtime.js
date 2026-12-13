export const catchFutureRuntime = `
pub(crate) async fn jayess_catch_future<T>(
    body: impl std::future::Future<Output = T>,
) -> std::thread::Result<T> {
    let mut body = std::pin::pin!(body);
    std::future::poll_fn(|context| {
        use std::task::Poll;
        match std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| body.as_mut().poll(context))) {
            Ok(Poll::Ready(value)) => Poll::Ready(Ok(value)),
            Ok(Poll::Pending) => Poll::Pending,
            Err(payload) => Poll::Ready(Err(payload)),
        }
    }).await
}
`;
