import { httpPullReader } from "./http-pull-reader.js";

export const httpStreamPull = `${httpPullReader}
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
                let notify = demand.clone();
                let mut reader = JayessHttpPullReader { demand: move || {
                    notify.pending.store(true, std::sync::atomic::Ordering::Relaxed);
                    notify.listeners.wake();
                }, chunks, current: Default::default() };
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
                let worker = &self.worker.readiness;
                let Some(chunk) = jayess_http_connected(next(), |_| {
                    if worker.completion().is_some() { return true; }
                    jayess_suspend_local(None, Some(worker.clone()));
                    false
                }).await else { break; };
                let end = chunk.is_none();
                if send.try_send(chunk).is_err() || end { break; }
            }
        }
        self.finish(None).await
    }
}
`;
