export function runtime_buffer() {
  return `
fn buffer_offset(value: &V, operation: &str) -> usize {
    index(value).unwrap_or_else(|| fault(&format!("buffer.{operation}: expected a nonnegative whole size or offset in range")))
}

fn buffer_range(start: usize, size: usize, length: usize, operation: &str) -> std::ops::Range<usize> {
    let end = start.checked_add(size).filter(|&end| end <= length)
        .unwrap_or_else(|| fault(&format!("buffer.{operation}: range is outside the buffer")));
    start..end
}

pub fn buffer_create(args: Vec<V>) -> V {
    let size = buffer_offset(&args[0], "create");
    let mut bytes = Vec::new();
    bytes.try_reserve_exact(size).unwrap_or_else(|_| fault("buffer.create: result is too large"));
    bytes.resize(size, 0);
    V::bytes(bytes)
}

pub fn buffer_fromBytes(args: Vec<V>) -> V {
    byte_buffer(&args[0]);
    arg(&args, 0)
}

pub fn buffer_toBytes(args: Vec<V>) -> V { buffer_fromBytes(args) }

pub fn buffer_read(args: Vec<V>) -> V {
    let start = buffer_offset(&args[1], "read");
    let size = buffer_offset(&args[2], "read");
    let bytes = borrow_bytes(&args[0]);
    copied_bytes(&bytes[buffer_range(start, size, bytes.len(), "read")])
}

pub fn buffer_write(args: Vec<V>) -> V {
    let start = buffer_offset(&args[1], "write");
    let destination = byte_buffer(&args[0]);
    let source = byte_buffer(&args[2]);
    let range = buffer_range(start, borrow_bytes(&args[2]).len(), borrow_bytes(&args[0]).len(), "write");
    if !std::ptr::eq(source, destination) {
        borrow_bytes_mut(&args[0])[range].copy_from_slice(&borrow_bytes(&args[2]));
    }
    arg(&args, 0)
}

pub fn buffer_concat(args: Vec<V>) -> V {
    V::bytes(with_items(&args[0], |items| {
        let mut result = Vec::new();
        for item in items {
            let bytes = borrow_bytes(item);
            result.try_reserve(bytes.len()).unwrap_or_else(|_| fault("buffer.concat: result is too large"));
            result.extend_from_slice(&bytes);
        }
        result
    }))
}
`;
}
