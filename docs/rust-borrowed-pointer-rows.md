# Rust pointers with borrowed contents

Pass the underlying Jayess value to Rust parameters such as
`Rc<(&str, &[u8])>` or `Pin<Box<&str>>`. The compiler constructs the
Rust pointer and keeps its referenced storage alive through the call.
Rust tuples and fixed arrays use positional Jayess arrays as usual.

`Box<T>`, `Rc<T>`, `Arc<T>`, and their pinned forms can also appear in
supported vector, shared slice, and boxed slice arguments. Jayess prepares
the backing rows first, then builds the pointers that refer to them.
Optional rows retain their presence, and returned references are copied
into Jayess values before the backing rows are dropped.

```rust
use std::{pin::Pin, sync::Arc};

type View<'a> = (&'a str, &'a [u8]);

pub fn pinned_rows<'a>(input: &[Option<Pin<Arc<View<'a>>>>]) -> Vec<Option<Pin<Arc<View<'a>>>>> {
    input.to_vec()
}
```

```js
import { pinned_rows } from "rust:pointer-rows";
import { fromArray, get } from "jayess:bytes";

function main() {
  for (const row of pinned_rows([null, ["sample", fromArray([42])]])) {
    if (row !== null) {
      const [label, bytes] = row;
      if (label === "sample") { return get(bytes, 0); }
    }
  }
  return 1;
}
```

The row conversion accepts shared references to supported contents.
Rows requiring mutable references or `'static` input storage are
rejected during signature discovery.

Run `node custom-test/rust-borrowed-pointer-rows/run.js` to verify both
compiler modes. The executable saved under `dist/` prints `42` and exits
with status `42`.
