export const expressListenerRuntime = `
fn express_concurrency(value: f64) -> Option<usize> {
    (value.fract() == 0.0 && (1.0..=1024.0).contains(&value)).then_some(value as usize)
}

async fn express_serve<F>(limit: usize, listening: impl Fn() -> bool, dispatch: impl Fn() -> F, shutdown: &ExpressShutdown,
    suspend: impl Fn(std::time::Instant))
where F: std::future::Future<Output = ()> {
    let jobs = (0..limit).map(|_| -> JayessFuture<'_, ()> {
        let (listening, dispatch) = (&listening, &dispatch);
        Box::pin(async move {
            while listening() {
                let result = jayess_catch_future(dispatch()).await;
                if let Err(payload) = result {
                    if listening() { std::panic::resume_unwind(payload); }
                }
            }
        })
    }).collect();
    express_until(jayess_join_local(jobs), || shutdown.deadline.get(), suspend).await;
}
`;
