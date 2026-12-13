# Fixed aggregate C exports in the standalone compiler

Use a JSON object for a record descriptor and a JSON array for a fixed
tuple descriptor. Both accept nested descriptors in `exportParameters`
and `exportReturns`. Wrap a record or tuple in `{ "$nullable": shape }` for
a layout with a `present` byte and a payload. Scalar fields use the same
[descriptors as scalar exports](standalone-shared-library.md).

```json
{
  "jayess": {
    "projectKind": "shared-library",
    "catchExportErrors": true,
    "exportParameters": { "describe": [["number", "boolean"]] },
    "exportReturns": { "describe": { "label": "string", "score": "number" } }
  }
}
```

```js
export function describe([score, active]) {
  return { score, label: active ? "active" : "inactive" };
}
```

Use the generated `jayess.h` as the declaration for native callers.
Each fixed aggregate uses positional C fields such as `item_0`.
The standalone compiler assigns record positions in lexicographic key
order and tuple positions in index order. Empty aggregates contain a
reserved byte. A nullable payload is meaningful when `present` is set.

The compiler copies input buffers during the call. It validates the
returned record keys and tuple lengths before handing ownership to the
caller. Enable `catchExportErrors` to receive a status for failed conversions
or escaping throws. Use `jayess_free_status_<export>` to release a checked
call's result. Use `jayess_free_return_<export>` if a directly returned
aggregate owns buffers. These functions release nested fields.
[C result ownership](native-export-release.md)

Run `node custom-test/standalone-abi-aggregates/run.js` to verify checked and
direct calls. The host prints `42` and is saved with both libraries and
headers under the probe's `dist/` directory.
