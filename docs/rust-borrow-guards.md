# Returned Rust borrow and lock guards

Rust crate functions can return `Ref<T>`, `RefMut<T>`, `MutexGuard<T>`,
`RwLockReadGuard<T>`, and `RwLockWriteGuard<T>` with their Rust lifetime
arguments. Signature discovery also resolves explicit imports and aliases
for these standard types. [Rust cell guards](https://doc.rust-lang.org/std/cell/struct.Ref.html) ·
[Rust mutex guards](https://doc.rust-lang.org/std/sync/struct.MutexGuard.html) ·
[Rust read-write lock guards](https://doc.rust-lang.org/std/sync/struct.RwLockWriteGuard.html)

The compiler copies supported contents through a shared reference while
the guard is alive. Jayess receives an ordinary value using the existing
Rust result conversions, such as a number, string, byte buffer, or fixed
aggregate. Supported borrowed text and slices are copied too. The
conversion drops its owned guard before propagating an error to Jayess.
Guard parameters remain outside the import surface.

`Option` preserves absence as `null`. A supported `Result`, including
`LockResult` and `TryLockResult`, passes through its converted success
value or throws the Rust error's display text. Rust controls how the
guard is acquired. [Rust lock results](https://doc.rust-lang.org/std/sync/type.LockResult.html) ·
[Rust nonblocking lock results](https://doc.rust-lang.org/std/sync/type.TryLockResult.html)

```rust
use std::sync::{Mutex, MutexGuard, TryLockResult};

static SCORE: Mutex<i16> = Mutex::new(42);

pub fn score() -> TryLockResult<MutexGuard<'static, i16>> {
    SCORE.try_lock()
}
```

With that crate declared as `guard-probe` in the [project manifest](native-interop.md#import-a-rust-crate),
Jayess reads the numeric result directly.

```js
import { score } from "rust:guard-probe";

function main() {
  return score();
}
```

Run `node custom-test/rust-borrow-guards/run.js` to compare both build modes
and test copied values, lock release, and catchable errors. The executable
prints `42` and is saved under `custom-test/rust-borrow-guards/dist/`.
