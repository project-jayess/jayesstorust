export const runtimeFileStream = `
pub fn stream_openReadSync(args: Vec<V>) -> V {
    let file = io_result(std::fs::File::open(text(&args[0])), "stream.openReadSync");
    V::native_value("fileReadStream", RefCell::new(Some(file)))
}

pub fn stream_openWriteSync(args: Vec<V>) -> V {
    let file = io_result(std::fs::File::create(text(&args[0])), "stream.openWriteSync");
    V::native_value("fileWriteStream", RefCell::new(Some(file)))
}

pub fn stream_closeSync(args: Vec<V>) -> V {
    let kind = value_kind(&args[0]);
    if !matches!(kind, "fileReadStream" | "fileWriteStream") { fault("stream.closeSync requires a file stream"); }
    let slot = native_payload::<FileStream>(&args[0], kind);
    if slot.borrow_mut().take().is_none() { fault("stream.closeSync: stream is closed"); }
    V::Null
}

pub fn stream_isFileReader(args: Vec<V>) -> V { V::Bool(value_kind(&args[0]) == "fileReadStream") }
pub fn stream_isFileWriter(args: Vec<V>) -> V { V::Bool(value_kind(&args[0]) == "fileWriteStream") }
pub fn stream_isSubprocessReader(args: Vec<V>) -> V { V::Bool(value_kind(&args[0]) == "subprocessStream") }

pub fn stream_readChunkSync(args: Vec<V>) -> V {
    let operation = "stream.readChunkSync";
    V::bytes(stream_read_piece(&args[0], chunk_size(&args[1], operation), operation, None))
}

fn stream_write(value: &V, bytes: &[u8], newline: bool, operation: &str) {
    with_file_stream(value, "fileWriteStream", operation, "stream is closed", |file| {
        file.write_all(bytes)?;
        if newline { file.write_all(b"\\n")?; }
        Ok(())
    });
}

pub fn stream_writeChunkSync(args: Vec<V>) -> V {
    stream_write(&args[0], &borrow_bytes(&args[1]), false, "stream.writeChunkSync");
    V::Null
}

pub fn stream_writeTextSync(args: Vec<V>) -> V {
    stream_write(&args[0], text(&args[1]).as_bytes(), false, "stream.writeTextSync");
    V::Null
}

pub fn stream_writeLineSync(args: Vec<V>) -> V {
    stream_write(&args[0], text(&args[1]).as_bytes(), true, "stream.writeLineSync");
    V::Null
}

pub fn stream_readAllBytesSync(args: Vec<V>) -> V {
    V::bytes(stream_collect_data(&args[0], StreamReadLimit::All, "stream.readAllBytesSync"))
}

fn stream_text(value: &V, bound: StreamReadLimit, operation: &str) -> String {
    io_result(decode_stream_text(stream_collect_data(value, bound, operation)), operation)
}

pub fn stream_readAllTextSync(args: Vec<V>) -> V {
    V::text(stream_text(&args[0], StreamReadLimit::All, "stream.readAllTextSync"))
}

pub fn stream_collectBytesSync(args: Vec<V>) -> V {
    let operation = "stream.collectBytesSync";
    V::bytes(stream_collect_data(&args[0], StreamReadLimit::Complete(byte_limit(&args[1], operation)), operation))
}

pub fn stream_collectTextSync(args: Vec<V>) -> V {
    let operation = "stream.collectTextSync";
    V::text(stream_text(&args[0], StreamReadLimit::Complete(byte_limit(&args[1], operation)), operation))
}

pub fn stream_readTextSync(args: Vec<V>) -> V {
    let operation = "stream.readTextSync";
    V::text(stream_text(&args[0], StreamReadLimit::Prefix(byte_limit(&args[1], operation)), operation))
}

pub fn stream_readLinesSync(args: Vec<V>) -> V {
    let operation = "stream.readLinesSync";
    let text = stream_text(&args[0], StreamReadLimit::Complete(byte_limit(&args[1], operation)), operation);
    V::sequence(text.lines().map(V::text).collect())
}
`;
