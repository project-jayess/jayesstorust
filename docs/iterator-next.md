# Stepping iterator handles

Import `next` from `jayess:iterator` to advance a Jayess generator or an imported Rust iterator by one item. The result has `done` and `value` fields. A yielded item has `done: false`, even when its value is `null`. An exhausted iterator returns `{ done: true, value: null }`.

Aliases, `next`, and `for...of` use the same cursor. A suspended generator executes until it yields, finishes, or throws.

For an async iterator, consume `next(cursor)` as a Jayess task.
[Pulling async iterators](async-iterator-pulls.md)

Use [`next(cursor, input)`](generator-input.md) to send a value to a
producer suspended at `receive(yield item, example)`.

`completion(handle)` reads the completion state without advancing the cursor. It returns `{ done, value }`. After a generator finishes, `value` retains its explicit number, boolean, string, byte buffer, or null return. A returned byte buffer keeps its original handle and identity. Before exhaustion, or when the iterator has no supported completion value, `value` is null. `next` continues to return null in its value field at exhaustion. A delegated generator retains its own completion on its own handle.

Use `completion(handle, example)` to read a fixed object, fixed array, resizable array, mutable object, immutable sequence, map, set, or parsed JSON return. The compiler uses the example's inferred type. Fixed shapes include field names, order, and types. Dynamic containers use their element type where applicable, so the example can have a different length or set of keys. An empty map or set or the result of `json.parse("null")` can serve as an example. The example is evaluated as an ordinary argument.

A matching return retains the original identity. An unfinished iterator or a different return shape yields null. Supported containers can hold scalars, byte buffers, and nested supported values.

An example can also be a scalar or a value with several possible types. The compiler uses all the example's inferred alternatives, including when the example is currently null. For example, a number-or-record example can retrieve either a number or a matching record. A number-only example such as `0` gives a number-or-null result.

The shape example can also be a cancellation token, validation schema, date, regular expression, incremental hash, filesystem watcher, key-value store, file stream, TCP socket, or polling TCP listener. These handles also work inside supported containers. Completion preserves the handle and its state, so changes made through another alias during yielding cleanup remain visible.

Use a Skia raster surface or a parsed scene as the shape example to retrieve those handles, including inside a supported container. The returned surface shares pixel storage with its original aliases.

Inline scene markup can also serve as a shape example. [Markup completion](collections-markup.md)

Native channels and thread handles can also be completion values. The example must have the same channel message type or worker result type as the returned handle. A channel retrieved from completion shares its queue and closed state with the original, and joining a retrieved thread handle consumes the same worker for every alias.

Callback-based TCP listeners returned by `net.listen` can be read with a matching completion example. The listener retains its original port, callback, and scheduled dispatch mode. Closing the retrieved handle closes the original listener and stops scheduled dispatch.

Typed event emitters from `events.create` retain their identity and listeners
through generator completion. The example must have the same payload types.
Run `node custom-test/generator-event-completion/run.js` to verify listener
registration during yielding cleanup and dispatch through the returned handle.

Bitmap and vector font handles from `jayess:font` can also be returned,
including as fields in a completion record. The handle keeps its identity
and can be passed to font measurement and drawing helpers after exhaustion.
Run `node custom-test/generator-font-completion/run.js` to verify this with
a bitmap font and yielding cleanup.

HTTP servers returned by `http.createServer` can also be completion values, including inside a fixed record. The retrieved server shares the original listener and request handler. Dispatching or closing it acts on the same server.

Generators can also return [HTTP replies and native windows](generator-response-window-completion.md).

A callable with [safe captures](mutable-objects.md#stored-callbacks) can also serve as the example for a callable return. The example supplies the parameter and return types. A match returns the original callable with its captured state.

[Iterators with cycle-safe storage](generator-iterator-completion.md) can also be returned. Completion preserves the original handle and its current position.

[Async tasks with cycle-safe storage](generator-task-completion.md) retain their identity, one-shot settlement, and typed rejections.

Run `node custom-test/generator-aggregate-completion/run.js` to verify fixed return shapes, identity preservation, and mismatches in both compiler modes.

Run `node custom-test/generator-container-completion/run.js` to verify shared mutable containers and immutable sequences.

Run `node custom-test/generator-handle-completion/run.js` to verify map, set, and parsed JSON identity and mismatched handle types.

Run `node custom-test/generator-native-completion/run.js` to verify cancellation state and nested schema handles across yielding cleanup.

Run `node custom-test/generator-skia-completion/run.js` to verify surface and scene identity through yielding cleanup. The executable prints `42` and is saved under `custom-test/generator-skia-completion/dist/`.

Run `node custom-test/generator-worker-completion/run.js` to verify channel identity, worker joins, and message type matching in both compiler modes. The executable prints `42` and is saved under `custom-test/generator-worker-completion/dist/`.

Run `node custom-test/generator-listener-completion/run.js` to verify scheduled dispatch through a retrieved listener on an ephemeral loopback port. The executable prints `42`.

Run `node custom-test/generator-http-completion/run.js` to make a loopback HTTP request through a server retrieved after yielding cleanup. The executable prints `42` and is saved under `custom-test/generator-http-completion/dist/`.

Run `node custom-test/generator-callable-completion/run.js` to verify callable identity, signature matching, and captured state.

Run `node custom-test/generator-completion-union/run.js` to verify nullable and mixed completion results, scalar filtering, and evaluation of the example.

Run `node custom-test/iterator-next/run.js` to verify interleaved pulls and loops, yielded nulls, and repeated exhaustion. The probe compares source-only output with the native build and places its executable in `dist`.
