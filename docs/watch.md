# Filesystem polling

`jayess:watch` provides `watch(path, options?)`, `poll(watcher)`, `close(watcher)`, and `isWatcher(value)`. The optional settings currently accept `null` or an empty object. The generated Rust uses only the standard library.

`watch` snapshots the immediate entries of an existing directory, or the named path when watching a file. A missing path starts with an empty file snapshot. `poll` compares the current snapshot with the previous successful one and returns `create`, `modify`, or `remove` events sorted by absolute path. Event paths use forward slashes on Windows.

Polling compares entry type, size, and modification time. Changes between polls can coalesce, and edits that preserve those metadata fields can go undetected. Watching a directory covers one level.

`close` releases the snapshot. Aliases share the closed state, and polling a closed handle raises a catchable exception.

Run `node custom-test/watch/run.js` to compare compiler modes and build the native probe. Run the executable in a writable directory where it can create and remove its own `watch-probe` folder. It prints `42` on success.
