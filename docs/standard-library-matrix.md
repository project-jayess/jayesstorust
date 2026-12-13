# Standard library inventory

This inventory links to the available `jayess:*` modules and their documented Rust backend behavior.

| Module | Available surface |
| --- | --- |
| [`jayess:array`](resizable-arrays.md) | Resizable arrays, indexed reads, [searches](array-search.md), [copies](array-copies.md), [callback traversal](array-callbacks.md), [joining and sorting](array-ordering.md), and [type guards](mutable-bindings.md#branch-narrowing) |
| [`jayess:archive`](archive.md) | Tar creation and extraction in memory, archive file I/O, and directory trees |
| [`jayess:assert`](assertions.md) | Truthiness, strict equality, and exception assertions |
| [`jayess:async`](async-await.md) | Task waiting, [ready tasks and recovery](async-composition.md), [ordered task batches](async-batch.md), [sleep and delay](async-timing.md), [native async workers](async-spawn.md), [task races](async-race.md), [first success](async-any.md), [deadlines and cancellation](async-worker-controls.md), and [cancellation waits](async-cancellation.md) |
| [`jayess:buffer`](buffer.md) | Zero-filled buffers, shared byte handles, checked reads and writes, and concatenation |
| [`jayess:bytes`](filesystem-binary.md) | Byte handles, UTF-8 conversion, indexed mutation, and [range and comparison helpers](byte-operations.md) |
| [`jayess:channel`](channels.md) | Typed nonblocking channels shared across native threads |
| [`jayess:canvas`](canvas-drawing.md) | Skia raster drawing, pixel snapshots and compositing, [registered-font text](canvas-text.md), [XML scene rendering](skia-xml-scene.md), and [element queries](skia-scene-query.md) |
| [`jayess:clipboard`](clipboard.md) | Native clipboard text reads, writes, and clearing |
| [`jayess:compress`](compress.md) | Stored DEFLATE and minimal gzip helpers with checksum validation |
| [`jayess:cli`](cli.md) | Explicit and native argument parsing, flags, options, and positionals |
| [`jayess:color`](color.md) | Color construction, RGB and RGBA parsing, hex formatting, and blending |
| [`jayess:console`](console.md) | Available. Standard input, output, and error helpers |
| [`jayess:cookie`](cookie.md) | Cookie parsing, Set-Cookie formatting, and HTTP request and response helpers |
| [`jayess:config`](config.md) | JSON, TOML, INI, and dotenv loading, shallow overlays, and key lookup |
| [`jayess:crypto`](crypto.md) | SHA digests, incremental hash handles, HMAC, HKDF-SHA256, random bytes, PEM containers, fingerprints, and X.509 metadata |
| [`jayess:csv`](csv.md) | CSV parsing and serialization with quoted fields and variable row lengths |
| [`jayess:date`](date.md) | UTC date values, ISO parsing and formatting, and millisecond arithmetic |
| [`jayess:dialog`](dialog.md) | Task-based native file, directory, and message dialogs on Windows, macOS, and Linux |
| [`jayess:dotenv`](dotenv.md) | Dotenv parsing and deterministic string-valued object formatting |
| [`jayess:encoding`](encoding.md) | Base64, hex, ASCII, UTF-16LE, and URI percent encoding |
| [`jayess:events`](events.md) | Synchronous named events with typed payloads, persistent and one-shot listeners, and identity-based removal |
| [`jayess:font`](bitmap-font.md) | Custom bitmap fonts, [JSON loading](bitmap-font-files.md), [TTF and OTF loading](vector-font-files.md), [system font selection](system-fonts.md), [named registration](font-registry.md), and [aligned Skia drawing](bitmap-font-alignment.md) |
| [`jayess:form`](form.md) | URL-encoded form parsing, formatting, and field mutation |
| [`jayess:fs`](filesystem-text.md) | Synchronous text and [binary I/O](filesystem-binary.md), [directory operations](filesystem-directory.md), [file metadata and copies](filesystem-metadata.md), and [recursive copy and removal](filesystem-tree.md). |
| [`jayess:fs/background`](background-filesystem.md) | Task-returning filesystem operations that start on native workers |
| [`jayess:glob`](glob.md) | Path wildcard matching and sorted recursive filesystem results |
| [`jayess:gpu`](skia-gpu-canvas.md) | Off-screen Direct3D 12 canvases, GPU devices, window-backed drawing, validation, and software fallback. [GPU device API](gpu-frames.md) |
| [`jayess:hash`](hash.md) | Hex digests for bytes, UTF-8 text, files, and readable streams |
| [`jayess:html`](html.md) | HTML escaping, string construction, and [subset sanitization](html-sanitize.md) |
| [`jayess:http`](http-client.md) | HTTP and [HTTPS client requests](https-client.md), response body helpers, [explicit server dispatch](http-server.md), and [signed cookies](http-signed-cookies.md) |
| [`jayess:image`](skia-image-pixels.md) | Skia software pixels, transforms, compositing, static image decoding, PNG encoding, and animation loading |
| [`jayess:ini`](ini.md) | Sectioned INI parsing, serialization, and typed lookup |
| [`jayess:iter`](iter.md) | Iterator consumption, callbacks, concatenation, and numeric ranges |
| [`jayess:iterator`](iterator-next.md) | Shared cursor pulls, typed generator completion, and [resumption inputs](generator-input.md) |
| [`jayess:json`](json-log.md) | Compact and [pretty serialization](json-pretty.md), [validation](json-validation.md), and [parsing with typed accessors](json-parse.md) |
| [`jayess:kv`](kv.md) | File-backed JSON key/value storage with sync and task-based operations |
| [`jayess:layout`](layout.md) | Rectangle construction, containment, intersection, inset, and grid subdivision |
| [`jayess:log`](json-log.md) | Level-based console output and JSON log formatting |
| [`jayess:markdown`](markdown.md) | Markdown tokenization, escaped HTML rendering, and subset sanitization |
| [`jayess:math`](math.md) | Available. Numeric operations, including variadic minimum and maximum |
| [`jayess:media`](gui-media.md) | Local native video and audio playback, seek, volume, and Skia frame access on Windows |
| [`jayess:mime`](mime.md) | MIME lookup, preferred extensions, text detection, and charset extraction |
| [`jayess:net`](tcp.md) | TCP sockets, explicit accepts, [listener callbacks](tcp-listener.md), [connection timeout and cancellation](tcp-connect-control.md), and [cancellable byte I/O](tcp-cancellation.md) |
| [`jayess:number`](number.md) | Available. Numeric predicates and strict decimal parsing |
| [`jayess:object`](mutable-objects.md) | Mutable objects with insertion, removal, lookup, [ordered enumeration](object-enumeration.md), and [bulk construction and updates](object-updates.md) |
| [`jayess:os`](os.md) | Platform, architecture, home and temporary directories, hostname, and newline style |
| [`jayess:path`](path.md) | Joining, normalization, parsing, formatting, resolution, and relative paths |
| [`jayess:process`](process.md) | Arguments, working directory, environment inspection, and explicit exit |
| [`jayess:querystring`](querystring.md) | Query-string parsing, serialization, and mutation |
| [`jayess:regex`](regex.md) | Pattern compilation, captures, splitting, and replacement |
| [`jayess:sokol`](sokol.md) | Managed window compatibility bindings and off-screen Skia backend selection. [Native SDK and GPU resource tasks](../checklist.md#optional-gpu-rendering) |
| [`jayess:stream`](file-streams.md) | Synchronous and [task-returning](async-streams.md) file stream operations, subprocess output reads, [UTF-8 writing and piping](stream-text.md), [chunk iterators](stream-chunks.md), [tee and batch piping](stream-pipe-batch.md), [complete or bounded collection](stream-collection.md), and [bounded text and line reads](stream-read-text.md) |
| [`jayess:string`](string.md) | Plain-text search, slicing, splitting, replacement, padding, repetition, and ASCII case conversion |
| [`jayess:subprocess`](subprocess.md) | Synchronous execution, child handles, timeouts, and [captured text, bytes, and JSON](subprocess-stdout.md) |
| [`jayess:system`](system.md) | Process arguments, working directory, environment lookup, and deferred exit status |
| [`jayess:terminal`](terminal.md) | ANSI styles, cursor and clear sequences, CSI stripping, and environment-backed dimensions |
| [`jayess:test`](native-test-runner.md) | Jayess-native test cases, assertions, and task-returning summaries |
| [`jayess:thread`](native-threads.md) | Native workers with transferable values, typed joins, and thread utilities |
| [`jayess:timers`](time.md) | Awaitable sleep and [callback timeouts and intervals](timer-callbacks.md) with explicit dispatch |
| [`jayess:time`](time.md) | Monotonic timestamps, elapsed time, and duration conversion and formatting |
| [`jayess:toml`](toml.md) | TOML configuration parsing and formatting through the dynamic JSON value model |
| [`jayess:url`](url.md) | URL parts, path joining, and raw query lookup and updates |
| [`jayess:validate`](validate.md) | Runtime schemas, strict configuration validation, and path-specific diagnostics |
| [`jayess:uuid`](uuid.md) | Random version 4 UUIDs and UUID text shape checking |
| [`jayess:watch`](watch.md) | Deterministic polling for files and immediate directory entries |
| `jayess:window` | native windows, events, and canvas presentation |
| [`jayess:webview`](webview.md) | native browser children, packaged page assets, navigation, and load events |
| [`jayess:workqueue`](workqueue.md) | Named worker spawning, typed batches, and ordered joins |
| [`jayess:xml`](xml.md) | XML element trees, mixed content, and escaped formatting |
| [`jayess:yaml`](yaml.md) | Configuration mappings, scalar arrays, parsing, and formatting |
| [`jayess:collections/map`](collections-map.md) | Insertion-ordered maps for scalars and byte-buffer identities, with snapshots and bulk operations |
| [`jayess:collections/set`](collections-set.md) | Insertion-ordered sets for scalars and byte-buffer identities, with set algebra |

See [standard-library architecture](standard-library.md) for integration policy and the [checklist](../checklist.md#pending-work) for pending API work.
