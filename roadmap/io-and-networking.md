# I/O and networking follow-up

The [standard-library inventory](../docs/standard-library-matrix.md) links to current Rust APIs. Port helper families atop the existing task, bytes, and native handle types.

## Streams

- [Read complete streams and enforce byte limits](../docs/stream-collection.md) with `readAllBytes`, `readAllText`, `collectBytes`, and `collectText`. The earlier `toBytes` and `toText` names were convenience aliases.
- `chunks(stream, chunkSize, maxChunks)` is the proposed bounded iterator of individual read tasks. The bounded `readText` helper and `readLines` build on the same read path. The original line helper split on newline.
- `writeText` encodes UTF-8, and `writeLine` appends a newline. `pipeText` reads and writes text. `copy` opens I/O handles and closes both when it finishes.
- `pipeAll` processes `{ read, write }` pairs left to right, and `tee` writes each input chunk to two destinations. `pipeWithCancellation` uses the task cancellation model for reads and writes. Define cancellation and cleanup while data is in flight. [Current stream tasks](../docs/async-streams.md)

## Subprocesses

- [Successful stdout helpers](../docs/subprocess-stdout.md) extract text, raw bytes, or parsed JSON in synchronous and task variants.
- Timeout and cancellation wrappers should reuse task composition and the existing process control options. Preserve completion fields and direct-child termination and reaping behavior.
- The original `spawnPipeline` was a sequence of executable-plus-argument stages. Each successful stage supplied its stdout as the next stage's stdin. Keep the explicit argument model and define failure, byte transfer, and output limits before adding this helper. [Current subprocess APIs](../docs/subprocess.md)

## HTTP

- Integrate existing body-stream producers and client/server cancellation with the [shared scheduler](async.md). Verify progress while requests or producers are pending, and retain existing request size limits and timeout diagnostics.
- Carry forward lifecycle inspection through `state(server)` and a reply status getter if needed. The original signed-cookie helpers were `signSession`, `verifySession`, `getSignedCookie`, and `setSignedCookie`. They used HMAC-SHA-256, represented the result as `value.signature`, and returned `null` for an invalid signature. Keep signing separate from cookie formatting and a session store.
- The original transport design separated TLS option validation, credentials, platform adapters, and HTTP parsing. Keep host-backed client HTTPS aligned with the [current client contract](../docs/https-client.md). Live server TLS and any broader connection policy should have separate slices. [Current HTTP server](../docs/http-server.md)
