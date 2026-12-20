export const runtimeStreamTasks = `
macro_rules! deferred_stream {
    ($($async:ident => $sync:ident),+ $(,)?) => {
        $(pub fn $async(args: Vec<V>) -> V { captured_task(args, |args| async move { $sync(args) }) })+
    };
}
deferred_stream! {
    stream_openRead => stream_openReadSync, stream_openWrite => stream_openWriteSync,
    stream_readChunk => stream_readChunkSync, stream_writeChunk => stream_writeChunkSync,
    stream_writeText => stream_writeTextSync, stream_writeLine => stream_writeLineSync,
    stream_close => stream_closeSync, stream_copy => stream_copySync,
    stream_readAllBytes => stream_readAllBytesSync, stream_readAllText => stream_readAllTextSync,
    stream_collectBytes => stream_collectBytesSync, stream_collectText => stream_collectTextSync,
    stream_readText => stream_readTextSync, stream_readLines => stream_readLinesSync,
    stream_pipe => stream_pipeSync, stream_pipeText => stream_pipeTextSync, stream_tee => stream_teeSync,
    stream_pipeWithCancellation => stream_pipeWithCancellationSync,
}

fn stream_chunks_impl(args: Vec<V>, deferred: bool, operation: &'static str) -> V {
    let size = chunk_size(&args[1], operation);
    let count = checked_byte_limit(number(&args[2]))
        .unwrap_or_else(|| fault(&format!("{operation}: expected a nonnegative whole chunk count in range")));
    let reader = args[0].clone();
    let captures = vec![Capture::Value(reader.clone())];
    generator(captures, false, move |port| async move {
        let exhausted = Rc::new(Cell::new(false));
        for _ in 0..count {
            if exhausted.get() { break; }
            let value = if deferred {
                let exhausted = exhausted.clone();
                captured_task(vec![reader.clone()], move |values| async move {
                    let bytes = if exhausted.get() { Vec::new() }
                    else { stream_read_piece(&values[0], size, "stream.readChunkSync", None) };
                    if bytes.is_empty() { exhausted.set(true); }
                    V::bytes(bytes)
                })
            } else {
                let bytes = stream_read_piece(&reader, size, "stream.readChunkSync", None);
                if bytes.is_empty() { break; }
                V::bytes(bytes)
            };
            yield_item(&port, value, false).await;
        }
        V::Null
    })
}

pub fn stream_chunksSync(args: Vec<V>) -> V { stream_chunks_impl(args, false, "stream.chunksSync") }
pub fn stream_chunks(args: Vec<V>) -> V { stream_chunks_impl(args, true, "stream.chunks") }
`;
