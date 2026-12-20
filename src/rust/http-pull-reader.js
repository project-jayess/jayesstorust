export const httpPullReader = `
struct JayessHttpPullReader<Notify> {
    demand: Notify,
    chunks: std::sync::mpsc::Receiver<Option<Vec<u8>>>,
    current: std::io::Cursor<Vec<u8>>,
}

impl<Notify: FnMut()> std::io::Read for JayessHttpPullReader<Notify> {
    fn read(&mut self, buffer: &mut [u8]) -> std::io::Result<usize> {
        if buffer.is_empty() { return Ok(0); }
        loop {
            let count = self.current.read(buffer)?;
            if count > 0 { return Ok(count); }
            self.current = Default::default();
            (self.demand)();
            match self.chunks.recv() {
                Ok(Some(chunk)) => self.current = std::io::Cursor::new(chunk),
                Ok(None) | Err(_) => return Ok(0),
            }
        }
    }
}

`;

export const httpStreamControl = `
#[derive(Default)]
struct JayessHttpStreamStop(std::sync::Arc<std::sync::atomic::AtomicBool>);

impl Drop for JayessHttpStreamStop {
    fn drop(&mut self) { self.0.store(true, std::sync::atomic::Ordering::Relaxed); }
}

async fn jayess_http_connected<F: std::future::Future>(future: F,
    mut worker_done: impl FnMut(&mut std::task::Context<'_>) -> bool) -> Option<F::Output> {
    let mut future = std::pin::pin!(future);
    std::future::poll_fn(|context| {
        if worker_done(context) { return std::task::Poll::Ready(None); }
        future.as_mut().poll(context).map(Some)
    }).await
}
`;
