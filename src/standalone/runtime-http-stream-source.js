import { join } from "jayess:array";
import { cancellableSubprocessRead } from "../rust/emit-subprocess-reader.js";

export function runtimeHttpStreamSource(hasHostIo) {
  return join([hasHostIo ? cancellableSubprocessRead : "", `
fn http_stream_source(value: &V, operation: &str, kind: &'static str) -> HttpStreamSource {
    if let V::Callable(callback) = value {
        if !callback.accepts(0) { fault("HTTP stream producers require a zero-argument callback"); }
        return HttpStreamSource::Local(callback.clone(), kind);
    }
`, hasHostIo ? `
    match value_kind(value) {
        "fileReadStream" => {
            let stream = native_payload::<FileStream>(value, "fileReadStream");
            let file = stream.borrow_mut().take().unwrap_or_else(|| fault(&format!("{operation}: file stream is closed")));
            return native_http_reader(file);
        }
        "subprocessStream" => {
            let stream = native_payload::<ProcessReader>(value, "subprocessStream");
            let cursor = stream.0.clone();
            let keepalive = stream.1.upgrade();
            return HttpStreamSource::Native(Box::new(move |buffer, stop| {
                let _keepalive = &keepalive;
                read_subprocess(&cursor, buffer.len(), |bytes| {
                    buffer[..bytes.len()].copy_from_slice(bytes);
                    bytes.len()
                }, || stop.load(std::sync::atomic::Ordering::Relaxed)).map(|count| count.unwrap_or(0))
            }));
        }
        _ => {}
    }
` : "", `
    native_http_reader(io::Cursor::new(http_payload(value)))
}
`], "");
}
