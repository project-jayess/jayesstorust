import { emitThrow } from "./emit-exceptions.js";
import { streamCopyRuntime } from "./stream-copy-runtime.js";

export function emitStreamCopy([source, destination, preservePermissions = "false"]) {
  return `{
    let source = ${source};
    let destination = ${destination};
    ${streamCopyRuntime()}
    copy_stream_file(&source, &destination, ${preservePermissions}).unwrap_or_else(|error| {
      ${emitThrow('format!("stream.copySync: {}", error)')}
    })
  }`;
}
