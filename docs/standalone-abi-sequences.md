# Sequence and byte layouts in the standalone C ABI

Use `{ "$sequence": element }` for an immutable sequence and
`{ "$vector": element }` for a resizable array. Declare the descriptors
in `exportParameters` and `exportReturns`. Elements can be scalars,
buffers, fixed records, tuples, or nested sequences and vectors.
`$nullable` adds a presence flag to a collection or fixed aggregate.

```json
{
  "jayess": {
    "projectKind": "shared-library",
    "catchExportErrors": true,
    "exportParameters": { "copyRows": [{ "$sequence": { "label": "string", "tag": "bytes" } }] },
    "exportReturns": { "copyRows": { "$sequence": { "label": "string", "tag": "bytes" } } }
  }
}
```

```js
export function copyRows(rows) {
  return rows;
}
```

The generated C header declares a typed `data` pointer and an element
count for each collection. Native inputs must stay readable and aligned
for the call. Jayess copies the contents. String and byte-buffer fields
use byte counts. `bytes` preserves every byte, including NUL and bytes
outside UTF-8.

The caller owns a successful returned sequence and its nested fields.
Release it with `jayess_free_status_<export>` for checked calls or
`jayess_free_return_<export>` for direct collection returns. Pass the
descriptor unchanged to the same library. An empty result has a null
pointer and a zero length. When checked conversion fails, Rust releases
allocations prepared for earlier fields before returning the error.

Run `node custom-test/standalone-abi-sequences/run.js` to build the
libraries and save a native host with both headers under `dist/`.
