# Fallible Rust collection returns

Rust collection returns use the ordinary native return conversion for
each entry. An `Ok` entry contributes its converted value. An `Err`
with a supported display type throws its text during conversion, so the
Jayess call either returns a complete collection or throws. This works
for string-keyed maps, deques, linked lists, and supported slices,
including copy-on-write slices. Fixed arrays preserve their length and
positional layout. Nullable entries preserve their presence.

```rust
use std::collections::BTreeMap;

pub fn scores(fail: bool) -> BTreeMap<String, Result<i16, String>> {
    let second = if fail { Err("invalid score".into()) } else { Ok(23) };
    BTreeMap::from([("first".into(), Ok(19)), ("second".into(), second)])
}
```

```js
import { scores } from "rust:score-probe";
import { get } from "jayess:object";

function main() {
  try {
    const values = scores(false);
    return (get(values, "first") ?? 0) + (get(values, "second") ?? 0);
  } catch (message) {
    return 1;
  }
}
```

Returned borrows, including text inside a tuple or option in a map,
are copied before the Rust arguments and their backing storage are
dropped. Pass collections or fixed arrays of outcomes into a Rust function
using checked variant records. An array's entry type is checked even when
the declared length is zero. [Rust `Result` argument records](rust-result-parameters.md)

Run `node custom-test/rust-fallible-collections/run.js` to compare the
transpile-only project with the native build. The executable in
`custom-test/rust-fallible-collections/dist/` checks copied values and
the error path, prints `42`, and exits with status `42`.
