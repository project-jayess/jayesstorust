export const expressWireStream = `
type ExpressChunkFuture = std::pin::Pin<Box<dyn std::future::Future<Output = Option<Vec<u8>>>>>;
type ExpressChunkReader = Box<dyn Fn() -> ExpressChunkFuture>;

enum ExpressStream {
    Native(JayessHttpRead, usize),
    Local(ExpressChunkReader, usize),
}

async fn express_send_reply(request: ExpressReplySender, mut reply: ExpressWireReply, stream: Option<ExpressStream>, head: bool) {
    let Some(stream) = stream.filter(|_| !head && !matches!(reply.status, 100..=199 | 204 | 304)) else {
        let _ = request.send(reply);
        return;
    };
    let (chunks, stopped) = reply.stream();
    if request.send(reply).is_err() { return; }
    match stream {
        ExpressStream::Native(read, chunk) => {
            let errors = chunks.clone();
            let result = std::thread::Builder::new().name("jayess-express-stream".into()).spawn(move || {
                express_write_native(read, chunk, chunks, stopped);
            });
            if let Err(error) = result { let _ = errors.try_send(Err(error)); }
        }
        ExpressStream::Local(read, chunk) => express_write_local(read, chunk, chunks).await,
    }
}

async fn express_write_local(read: ExpressChunkReader, chunk: usize, chunks: ExpressChunks) {
    let mut buffer = express_hyper::body::Bytes::new();
    while let Ok(slot) = chunks.reserve().await {
        if buffer.is_empty() {
            let next = express_tokio::select! { biased; _ = chunks.closed() => None, chunk = read() => chunk };
            let Some(next) = next else { break; };
            buffer = next.into();
            if buffer.is_empty() { continue; }
        }
        slot.send(Ok(buffer.split_to(chunk.min(buffer.len()))));
    }
}

fn express_write_native(mut read: JayessHttpRead, chunk: usize, chunks: ExpressChunks,
    stopped: std::sync::Arc<std::sync::atomic::AtomicBool>) {
    use std::sync::atomic::Ordering;
    let mut buffer = vec![0; chunk];
    while !stopped.load(Ordering::Relaxed) && !chunks.is_closed() {
        match read(&mut buffer, &stopped) {
            Ok(0) => break,
            Ok(count) => {
                let bytes = express_hyper::body::Bytes::copy_from_slice(&buffer[..count]);
                if chunks.blocking_send(Ok(bytes)).is_err() { break; }
            }
            Err(error) => { let _ = chunks.blocking_send(Err(error)); break; }
        }
    }
}
`;
