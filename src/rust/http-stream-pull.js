export const httpStreamPull = `
#[derive(Default)]
struct JayessHttpDemand {
    pending: std::sync::atomic::AtomicBool,
    listeners: JayessWaitListeners,
}

impl JayessLocalEvent for JayessHttpDemand {
    fn listeners(&self) -> &JayessWaitListeners { &self.listeners }
    fn ready(&self) -> bool { self.pending.load(std::sync::atomic::Ordering::Relaxed) }
}

impl JayessHttpDemand {
    async fn next(self: &std::sync::Arc<Self>, worker: &std::sync::Arc<JayessWorkerReadiness>) -> bool {
        use std::task::Poll;
        std::future::poll_fn(|_| {
            if worker.completion().is_some() { return Poll::Ready(false); }
            if self.pending.swap(false, std::sync::atomic::Ordering::Relaxed) { return Poll::Ready(true); }
            jayess_suspend_local(None, Some(self.clone()));
            jayess_suspend_local(None, Some(worker.clone()));
            Poll::Pending
        }).await
    }
}

struct JayessHttpPullReader {
    demand: std::sync::Arc<JayessHttpDemand>,
    chunks: std::sync::mpsc::Receiver<Option<Vec<u8>>>,
    current: std::io::Cursor<Vec<u8>>,
}

impl std::io::Read for JayessHttpPullReader {
    fn read(&mut self, buffer: &mut [u8]) -> std::io::Result<usize> {
        if buffer.is_empty() { return Ok(0); }
        loop {
            let count = self.current.read(buffer)?;
            if count > 0 { return Ok(count); }
            self.current = Default::default();
            self.demand.pending.store(true, std::sync::atomic::Ordering::Relaxed);
            self.demand.listeners.wake();
            match self.chunks.recv() {
                Ok(Some(chunk)) => self.current = std::io::Cursor::new(chunk),
                // Dropping the local task leaves the body at the last supplied chunk.
                Ok(None) | Err(_) => return Ok(0),
            }
        }
    }
}

#[derive(Default)]
struct JayessHttpStreamStop(std::sync::Arc<std::sync::atomic::AtomicBool>);

impl Drop for JayessHttpStreamStop {
    fn drop(&mut self) {
        self.0.store(true, std::sync::atomic::Ordering::Relaxed);
    }
}

impl JayessHttpTransport {
    async fn stream(
        self, status: u16, headers: Vec<jayess_tiny_http::Header>, prefix: Vec<u8>, source: JayessHttpSource, chunk: usize,
    ) -> std::io::Result<()> {
        let stop = JayessHttpStreamStop::default();
        let (source, produce) = match source {
            JayessHttpSource::Native(read) => (read, None),
            JayessHttpSource::Local(next) => {
                let demand = std::sync::Arc::new(JayessHttpDemand::default());
                let (send, chunks) = std::sync::mpsc::sync_channel(1);
                let mut reader = JayessHttpPullReader { demand: demand.clone(), chunks, current: Default::default() };
                let read: JayessHttpRead = Box::new(move |buffer, _| std::io::Read::read(&mut reader, buffer));
                (read, Some((next, demand, send)))
            }
        };
        let reader = JayessHttpStreamReader {
            prefix: std::io::Cursor::new(prefix), source, chunk, stopped: stop.0.clone(),
        };
        let response = JayessHttpStreamReply { status, headers, reader };
        let _ = self.reply.send(JayessHttpOutput::Stream(response));
        if let Some((next, demand, send)) = produce {
            while demand.next(&self.worker.readiness).await {
                let chunk = next().await;
                let end = chunk.is_none();
                if send.try_send(chunk).is_err() || end { break; }
            }
        }
        self.finish(None).await
    }
}
`;
