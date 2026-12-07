# File metadata and copies

`statSync(path)` from `jayess:fs` follows symbolic links and returns a record with four fields.

| Field | Type | Meaning |
| --- | --- | --- |
| `exists` | Boolean | Whether the path resolves to an existing entry. |
| `isFile` | Boolean | Whether the entry is a regular file. |
| `isDirectory` | Boolean | Whether the entry is a directory. |
| `size` | Number | File size in bytes, or zero for other entries. |

A missing path returns three false flags and size zero. Other metadata errors throw a catchable string.

Use [`lstatSync` and `readLinkSync`](filesystem-links.md) to inspect the link itself.

`copySync(fromPath, toPath)` copies file contents and returns `null`. It creates the destination or replaces its contents. It buffers the source bytes before opening the destination, so a failed source read leaves the destination untouched and paths that refer to the same file retain their contents. Memory use scales with the source size. The operation copies contents only, and a failed destination write can leave a partial file.

Run `node custom-test/filesystem-metadata/run.js` to build and run the probe in a scratch directory under `temp/`. It prints the byte size `2` for a copied UTF-8 file and exits with status `42`.
