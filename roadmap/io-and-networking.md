# I/O and networking follow-up

The [standard-library inventory](../docs/standard-library-matrix.md) links to current Rust APIs. Port helper families atop the existing task, bytes, and native handle types.

## Streams

- [Read complete streams and enforce byte limits](../docs/stream-collection.md) with `readAllBytes`, `readAllText`, `collectBytes`, and `collectText`. The earlier `toBytes` and `toText` names were convenience aliases.
- [Chunk iterators](../docs/stream-chunks.md) provide bounded, lazy chunks and individual read tasks.
- [Bounded text and line reads](../docs/stream-read-text.md) read a UTF-8 prefix or collect complete lines under a byte limit.
- [Text stream helpers](../docs/stream-text.md) write UTF-8, append line endings, and validate text during piping.
- [Streaming file copies](../docs/stream-copy.md) transfer bytes to a new file and close both handles.
- [Tee and batch piping](../docs/stream-pipe-batch.md) support two destinations and ordered lists of stream pairs.
- [Cancellable piping](../docs/stream-cancellation.md) checks shared tokens between file chunks and while waiting for subprocess output.

## Subprocesses

- [Successful stdout helpers](../docs/subprocess-stdout.md) extract text, raw bytes, or parsed JSON in synchronous and task variants.
- [Pipeline deadlines and cancellation](../docs/subprocess-pipeline-controls.md) reuse the existing direct-child control and apply one deadline across all stages. General task timeout and cancellation wrappers follow the [async roadmap](async.md).
- [Spawned pipelines](../docs/async-worker-timers.md) share the native-worker wait and can be cancelled by a scheduled callback during collection.
- [Bounded pipelines](../docs/subprocess-pipeline.md) run executable-plus-argument stages in order, pass raw stdout to the next stage, and stop on failures or byte limits.

## HTTP

- [Native HTTP request waits](../docs/http-scheduled-client.md) dispatch callbacks that can serve a local request, stream its reply, or cancel a pending client task.
- [HTTP dispatch waits](../docs/http-server-lifecycle.md) share the timer queue while waiting for a new request. Server aliases expose listener state, and reply handles expose the configured status.
- Integrate existing body-stream producers and client/server cancellation with the [shared scheduler](async.md). Verify progress while requests or producers are pending, and retain existing request size limits and timeout diagnostics.
- [Signed-cookie helpers](../docs/http-signed-cookies.md) port the HMAC-SHA-256 session format and reuse the existing Cookie and Set-Cookie helpers.
- The original transport design separated TLS option validation, credentials, platform adapters, and HTTP parsing. Keep host-backed client HTTPS aligned with the [current client contract](../docs/https-client.md). Live server TLS and any broader connection policy should have separate slices. [Current HTTP server](../docs/http-server.md)
