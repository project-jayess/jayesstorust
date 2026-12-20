import { join } from "jayess:array";
import { cancellableSubprocessRead, subprocessRead } from "../rust/emit-subprocess-reader.js";
import { streamCollectionRuntime } from "../rust/stream-collection-runtime.js";
import { byteLimitRuntime, chunkSizeRuntime } from "../rust/stream-limits-runtime.js";

export function runtimeStreamReader() {
  return join([streamCollectionRuntime, chunkSizeRuntime, byteLimitRuntime, subprocessRead, `
type FileStream = RefCell<Option<std::fs::File>>;

mod cancellable_pipe_read {
    use super::*;
    ${cancellableSubprocessRead}
    pub(super) fn bytes(reader: &ProcessReader, size: usize, token: &JayessControlToken) -> io::Result<Option<Vec<u8>>> {
        read_subprocess(&reader.0, size, |bytes| bytes.to_vec(), || token.get().is_some())
    }
}

impl std::io::Read for &ProcessReader {
    fn read(&mut self, buffer: &mut [u8]) -> io::Result<usize> {
        read_subprocess(&self.0, buffer.len(), |bytes| {
            buffer[..bytes.len()].copy_from_slice(bytes);
            bytes.len()
        })
    }
}

fn chunk_size(value: &V, operation: &str) -> usize {
    checked_chunk_size(number(value)).unwrap_or_else(|| fault(&format!("{operation}: expected a positive whole chunk size")))
}

fn byte_limit(value: &V, operation: &str) -> usize {
    checked_byte_limit(number(value))
        .unwrap_or_else(|| fault(&format!("{operation}: expected a nonnegative whole byte limit in range")))
}

fn with_file_stream<T>(
    value: &V, kind: &str, operation: &str, closed: &str, run: impl FnOnce(&mut std::fs::File) -> io::Result<T>,
) -> T {
    let handle = native_payload::<FileStream>(value, kind);
    let mut slot = handle.borrow_mut();
    let file = slot.as_mut().unwrap_or_else(|| fault(&format!("{operation}: {closed}")));
    io_result(run(file), operation)
}

fn stream_read_piece(value: &V, size: usize, operation: &str, token: Option<&JayessControlToken>) -> Vec<u8> {
    match value_kind(value) {
        "fileReadStream" => with_file_stream(value, "fileReadStream", operation, "stream is closed",
            |file| read_stream_data(file, StreamReadLimit::Prefix(size))),
        "subprocessStream" => {
            let reader = native_payload::<ProcessReader>(value, "subprocessStream");
            let _keepalive = reader.1.upgrade();
            if let Some(token) = token {
                io_result(cancellable_pipe_read::bytes(&reader, size, token), operation)
                    .unwrap_or_else(|| fault(token.get().expect("cancelled stream")))
            } else {
                io_result(read_subprocess(&reader.0, size, |bytes| bytes.to_vec()), operation)
            }
        }
        _ => fault(&format!("{operation}: expected a readable stream")),
    }
}

fn stream_collect_data(value: &V, limit: StreamReadLimit, operation: &str) -> Vec<u8> {
    match value_kind(value) {
        "fileReadStream" => with_file_stream(value, "fileReadStream", operation, "stream is closed",
            |file| read_stream_data(file, limit)),
        "subprocessStream" => {
            let reader = native_payload::<ProcessReader>(value, "subprocessStream");
            let _keepalive = reader.1.upgrade();
            io_result(read_stream_data(reader.as_ref(), limit), operation)
        }
        _ => fault(&format!("{operation}: expected a readable stream")),
    }
}
`], "");
}
