# File-backed key/value store

`jayess:kv` stores one JSON value per key. `open(root, options?)` creates the directory if needed and returns a handle to it. The optional settings accept `null` or an empty object.

- `setSync(store, key, value)` writes a JSON-compatible value. It stages the complete JSON in the store directory before replacing the entry.
- `getSync(store, key)` returns a dynamic [JSON value](json-parse.md) or Jayess `null` for a missing key. A stored JSON null is a present value with JSON kind `"null"`.
- `hasSync(store, key)` checks for an entry. `deleteKeySync(store, key)` returns whether it removed one. `keysSync(store)` returns keys in sorted order.

The corresponding names without `Sync` return tasks that run when consumed. Keys are case-sensitive and use UTF-8. They must be nonempty and cannot contain slashes, backslashes, colons, or `..`. Filenames encode keys so case-sensitive keys remain distinct on case-insensitive filesystems. The directory handle confines file operations to the opened store.

Use `transpileFile()` or `compileFile()` to generate the project with its directory-access dependency. Run `node custom-test/kv/run.js` to build and run the native probe. Its executable prints `42` when run in a writable directory where it can create its own `kv-probe` store.
