# Streaming HTTP responses

`sendTextStream(response, source, options?, chunkSize?)` and `sendBytesStream(response, source, options?, chunkSize?)` from `jayess:http` return tasks. Both accept readable file handles from `jayess:stream`. Consuming the task transfers the open file to the response and seals it. All aliases to the original stream are then closed. For in-memory sources, pass a string to `sendTextStream` or a byte buffer to `sendBytesStream`. The task takes an owned copy when it runs.

After the handler returns, dispatch sends any buffered prefix followed by the source data. Files stream from their current position. The default read size is 8 KiB. Provide a positive whole `chunkSize` to bound each source read. Text streaming defaults to `text/plain; charset=utf-8`. Supply UTF-8 content when streaming a file as text. [Chunked writes and backpressure](http-stream-backpressure.md)

Options follow the [buffered send helpers](http-send.md). Invalid options and invalid read sizes raise catchable exceptions before the file is transferred or the in-memory source is copied. Incremental client reads remain open.

Both send helpers also accept a [subprocess output stream](subprocess.md) from `stdout(child)` or `stderr(child)`. Dispatch reads from the shared cursor, waits for output as it arrives, and ends the response at EOF. The response reader keeps the producer alive until the reader is dropped. The subprocess capture still retains its output for `join(child)`, so this source does not bound the subprocess capture buffer.

Run `node custom-test/http-streaming/run.js` to verify both project modes and run the loopback probe. It prints `42` and saves the executable in `custom-test/http-streaming/dist/`. Launch the executable from a writable working directory.

Run `node custom-test/http-subprocess-stream/run.js` to verify chunked subprocess output from a partially consumed stream. Its executable also prints `42`.

## Async producers

Pass a zero-argument callable that returns a fresh task on each invocation. The task must resolve to a string or `null` for `sendTextStream`, or bytes or `null` for `sendBytesStream`. Dispatch pulls one chunk at a time after the handler returns and uses the existing timer queue when a producer awaits `jayess:timers` sleep. An empty chunk is skipped and `null` ends the body. The producer may capture cycle-safe state.

An [inline async arrow](async-expressions.md) can produce the chunks directly.
A producer can await concurrent local work before it returns the next
chunk. [HTTP tasks and the local scheduler](http-local-scheduler.md)

```js
import { sendTextStream } from "jayess:http";
import { sleep } from "jayess:timers";

async function nextChunk(state) {
  await sleep(10);
  if (state.sent) { return null; }
  state.sent = true;
  return "hello\n";
}

async function handler(request, reply) {
  const state = { sent: false };
  await sendTextStream(reply, () => nextChunk(state));
}
```

Keep producer chunks reasonably sized. The response reader holds one producer chunk at a time, and `chunkSize` bounds reads from that chunk. An exception raised while producing a chunk propagates through dispatch.

Run `node custom-test/http-async-producer/run.js` to verify both compiler modes and run the loopback probe. It prints `42` and saves the executable under `custom-test/http-async-producer/dist/`.

An HTTP client waiting on the same thread can [run a scheduled dispatch](http-scheduled-client.md)
and consume the streamed reply while the transport progresses on a native worker.
