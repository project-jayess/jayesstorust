# Cancellation tokens and filesystem watchers in collections

Use a cancellation token or filesystem watcher as a map key, map value, or set member. Keys and members compare by handle identity. Two watchers on the same path are distinct members. Cancelling a registered token or closing a registered watcher preserves its identity.

When reading a value from a collection, narrow it with `isCancellationToken(value)` from `jayess:async` or `isWatcher(value)` from `jayess:watch`. The retrieved handle aliases the original and observes its current state.

Run `node custom-test/collections-native-identity/run.js` to verify map lookups, cancellation through an alias, and set difference. The probe prints `42` and saves the executable in `custom-test/collections-native-identity/dist`.

## File streams

Maps and sets also accept file readers and writers. Reopening a path creates a distinct handle. A stream retrieved from a collection shares the cursor and close state of the original. Narrow a retrieved value with `isFileReader(value)` or `isFileWriter(value)` from `jayess:stream` before calling a direction-specific operation.

Run `node custom-test/collections-file-streams/run.js` to build the probe and run it in a scratch directory. It prints `42` and saves its executable under `custom-test/collections-file-streams/dist`.

## TCP handles

Maps and sets accept connected TCP sockets and polling listeners created with `net.bind`. Use `net.isSocket(value)` or `net.isPollingListener(value)` to narrow a retrieved value. Each connection or bind has its own identity. Closing a retrieved handle closes the same endpoint for every alias.

Callback-backed listeners created with `net.listen` remain outside the collection member types because their callbacks can retain other handles.

Run `node custom-test/collections-tcp/run.js` to build the loopback probe. It binds an ephemeral port, sends one byte through the stored socket, prints `42`, and saves the executable under `custom-test/collections-tcp/dist`.

## Subprocess handles

Maps and sets accept handles returned by `subprocess.spawn` and readers returned by `subprocess.stdout` or `subprocess.stderr`. Use `subprocess.isProcessHandle(value)` or `stream.isSubprocessReader(value)` to narrow a retrieved value.

Joining a stored process handle consumes the process for all aliases while preserving the handle's identity. Reader aliases share a cursor, and separately opened readers have independent cursors. Existing readers can drain output after the process has been joined.

Run `node custom-test/collections-subprocess/run.js` to verify process and reader identity, shared cursor advancement, and reads after joining. The probe prints `42` and saves its executable under `custom-test/collections-subprocess/dist`.

## Timer tokens

Store the `token` field from `timers.setTimeout` or `timers.setInterval` as a map key, map value, or set member. Use `timers.isTimerToken(value)` to narrow a retrieved value. Two scheduled timers have distinct identities even if their callbacks and delays are the same. Running or cancelling a timer preserves the token's identity in a collection.

Run `node custom-test/collections-timer-token/run.js` to verify both compiler modes and run the native probe. It prints `42` and saves its executable under `custom-test/collections-timer-token/dist`.

## Validation schemas

Use schemas from `jayess:validate` as map keys, map values, and set members. Separately constructed schemas have distinct identities, even when they describe the same shape. Use `validate.isSchema(value)` to narrow a retrieved value before passing it to `validate.validate` or `validate.assertValid`.

Run `node custom-test/collections-schema/run.js` to verify both compiler modes and run the native probe. It prints `42` and saves its executable under `custom-test/collections-schema/dist`.

## UTC dates

Use date handles from `jayess:date` as map keys, map values, or set members. Keys and members compare by handle identity, so separately constructed dates with equal timestamps remain distinct. Use `date.isDate(value)` to narrow a retrieved value before calling date operations.

The collection representation stores dates as validated millisecond timestamps behind shared handles. Cargo includes Chrono when the program uses date operations. Collection-only programs need no date dependency.

Run `node custom-test/collections-date/run.js` to compare compiler modes and build the probe. The executable prints `42` and is saved under `custom-test/collections-date/dist/`.

## Regular expressions and incremental hashes

Compiled regular expressions and incremental hash handles can be map keys, map values, and set members. Keys and members compare by handle identity. Use `regex.isRegex(value)` or `crypto.isHash(value)` to narrow a retrieved value. Updating a retrieved hash handle updates the same hash state for all aliases.

Collection-only builds require neither the regex crate nor ring. Cargo includes those dependencies when the program uses the corresponding native operations.

Run `node custom-test/collections-opaque-handles/run.js` to verify both compiler modes and run the native probe. It prints `42` and saves the executable under `custom-test/collections-opaque-handles/dist/`.

## Key-value stores

Use an opened `jayess:kv` store as a map key, a map value, or a set member. Use `kv.isStore(value)` to narrow a retrieved value. The retrieved handle keeps the original directory open and supports both synchronous and deferred operations. Reopening the same path creates a distinct handle, even though both handles access the same persisted data.

Run `node custom-test/collections-kv/run.js` to compare both compiler modes and exercise the store in a scratch directory under `temp/`. The executable prints `42` and is saved under `custom-test/collections-kv/dist/`.

## Skia animations

Use a clip from `image.loadAnimation` as a map key, map value, or set member. Separate loads of the same file have distinct identities. Narrow a retrieved value with `image.isAnimation(value)` and use it in a scene's `images` options. The scene keeps its own playback position when it uses a shared clip.

Run `node custom-test/collections-animation/run.js` to verify both compiler modes and play a two-frame GIF from a stored handle. The probe writes the GIF under `temp/` and saves an executable that prints `42` under `custom-test/collections-animation/dist/`.

## Parsed Skia scenes

Use a scene from `canvas.parseScene` as a map key, map value, or set member. Separate parses of the same markup produce distinct identities. `canvas.isScene(value)` narrows a retrieved scene for use with `canvas.drawScene`. Collection-only builds remain independent of Skia and its XML parser.

Run `node custom-test/collections-scene/run.js` to verify both compiler modes and check a pixel drawn from a retrieved scene. The executable prints `42` and is saved under `custom-test/collections-scene/dist/`.
