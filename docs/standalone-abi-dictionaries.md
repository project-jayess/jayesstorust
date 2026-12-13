# Mutable dictionaries in the standalone C ABI

Declare `{ "$dictionary": value }` in `exportParameters` and
`exportReturns` for a mutable string-keyed object. Wrap the descriptor
with `$nullable` to distinguish an absent dictionary from an empty one.

```json
{
  "jayess": {
    "projectKind": "shared-library",
    "catchExportErrors": true,
    "exportParameters": { "update": [{ "$dictionary": "string?" }] },
    "exportReturns": { "update": { "$dictionary": "string?" } }
  }
}
```

```js
import { set } from "jayess:object";

export function update(labels) {
  set(labels, "state", "ready");
  return labels;
}
```

The generated header describes a typed pointer and an entry count. Each
entry holds the UTF-8 key first and the value second. Jayess copies the
input and takes the last value for duplicate keys. The result includes
present null values and sorts entries by key. Release the returned keys
and values with the whole-result release function in the header.

Use `get`, `has`, `set`, and `remove` to work with a mutable dictionary.
`mutable` and `fromEntries` create dictionaries, and `assign` updates
existing fields or inserts keys on a mutable target. `keys`, `values`,
and `entries` return snapshots.

Run `node custom-test/standalone-abi-dictionaries/run.js` to build the
checked and direct libraries with a native host under `dist/`.
