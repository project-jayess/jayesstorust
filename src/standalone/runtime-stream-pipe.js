import { join } from "jayess:array";
import { utf8PipeRuntime } from "../rust/utf8-pipe-runtime.js";

export function runtimeStreamPipe() {
  return join([utf8PipeRuntime, `
fn stream_cancelled(token: Option<&JayessControlToken>) {
    if let Some(reason) = token.and_then(|token| token.get()) { fault(reason); }
}

fn stream_transfer(
    reader: &V, writers: &[V], size: usize, operation: &str, utf8: bool, token: Option<&JayessControlToken>,
) {
    use std::io::Seek as _;
    stream_cancelled(token);
    let destinations: Vec<_> = writers.iter().map(|writer| native_payload::<FileStream>(writer, "fileWriteStream")).collect();
    if destinations.iter().any(|writer| writer.borrow().is_none()) {
        fault(&format!("{operation}: destination stream is closed"));
    }
    let mut remaining = if value_kind(reader) == "fileReadStream" {
        with_file_stream(reader, "fileReadStream", operation, "source stream is closed", |file| {
            let metadata = file.metadata()?;
            Ok(if metadata.is_file() { Some(metadata.len().saturating_sub(file.stream_position()?)) } else { None })
        })
    } else { None };
    let mut pending = Vec::new();
    let write = |bytes: &[u8]| -> io::Result<()> {
        for writer in &destinations {
            let mut slot = writer.borrow_mut();
            let file = slot.as_mut().ok_or_else(|| io::Error::other("destination stream is closed"))?;
            file.write_all(bytes)?;
        }
        Ok(())
    };
    loop {
        stream_cancelled(token);
        if remaining == Some(0) { break; }
        let limit = remaining.map_or(size, |left| (size as u64).min(left) as usize);
        let bytes = stream_read_piece(reader, limit, operation, token);
        if bytes.is_empty() { break; }
        if utf8 { io_result(write_utf8_chunk(&mut pending, &bytes, write), operation); }
        else { io_result(write(&bytes), operation); }
        remaining = remaining.map(|left| left - bytes.len() as u64);
    }
    stream_cancelled(token);
    if !pending.is_empty() { fault(&format!("{operation}: invalid UTF-8")); }
}

pub fn stream_pipeSync(args: Vec<V>) -> V {
    let operation = "stream.pipeSync";
    stream_transfer(&args[0], &args[1..2], chunk_size(&args[2], operation), operation, false, None);
    V::Null
}

pub fn stream_pipeTextSync(args: Vec<V>) -> V {
    let operation = "stream.pipeTextSync";
    stream_transfer(&args[0], &args[1..2], chunk_size(&args[2], operation), operation, true, None);
    V::Null
}

pub fn stream_teeSync(args: Vec<V>) -> V {
    let operation = "stream.teeSync";
    stream_transfer(&args[0], &args[1..3], chunk_size(&args[3], operation), operation, false, None);
    V::Null
}

pub fn stream_pipeWithCancellationSync(args: Vec<V>) -> V {
    let operation = "stream.pipeWithCancellationSync";
    let token = cancellation_token(&args[3], operation);
    stream_transfer(&args[0], &args[1..2], chunk_size(&args[2], operation), operation, false, Some(token));
    V::Null
}

fn stream_pipe_pairs(value: &V) -> Vec<(V, V)> {
    with_items(value, |items| items.iter().map(|pair| with_object_fields(pair, |fields| {
        let reader = fields.get("read").unwrap_or_else(|| fault("Stream pair requires a read field"));
        let writer = fields.get("write").unwrap_or_else(|| fault("Stream pair requires a write field"));
        (reader.clone(), writer.clone())
    })).collect())
}

fn stream_pipe_batch(pairs: Vec<(V, V)>, size: &V, operation: &str) -> V {
    let size = chunk_size(size, operation);
    for (reader, writer) in pairs {
        stream_transfer(&reader, std::slice::from_ref(&writer), size, operation, false, None);
    }
    V::Null
}

pub fn stream_pipeAllSync(args: Vec<V>) -> V {
    stream_pipe_batch(stream_pipe_pairs(&args[0]), &args[1], "stream.pipeAllSync")
}

pub fn stream_pipeAll(args: Vec<V>) -> V {
    let pairs = stream_pipe_pairs(&args[0]);
    let size = args[1].clone();
    let captures = pairs.iter().flat_map(|(reader, writer)| [reader.clone(), writer.clone()])
        .map(Capture::Value).collect();
    V::task(captures, async move { stream_pipe_batch(pairs, &size, "stream.pipeAll") })
}
`], "");
}
