# Borrowed and unsized Rust pins

Jayess can import Rust functions that use `Pin<&T>` for supported shared
references. Arguments use the same conversion and call-scoped storage as
`&T`. The bridge pins the converted pointer with Rust's safe constructor.
[Rust `Pin::new`](https://doc.rust-lang.org/std/pin/struct.Pin.html#method.new)

```rust
use std::pin::Pin;

pub fn sum(input: Pin<&[i16]>) -> i16 {
    input.iter().sum()
}
```

```js
import { sum } from "rust:pin-probe";

function main() {
  return sum([19, 23]);
}
```

The bridge copies returned contents through a shared view. A return may
borrow its input or static Rust storage, and its Jayess result remains
valid after the Rust borrow ends. Rust input lifetimes must fit the call.
[Rust `Pin::get_ref`](https://doc.rust-lang.org/std/pin/struct.Pin.html#method.get_ref)

Pinned `&mut [u8]`, `&mut Vec<u8>`, and `&mut [u8; N]` parameters
borrow the original Jayess byte buffer, so in-place changes are visible
through its aliases. Fixed-size borrows require exactly `N` bytes. A
conflicting borrow throws a catchable string. Returned bytes are copied.

`Pin<Box<T>>`, `Pin<Rc<T>>`, and `Pin<Arc<T>>` also accept supported
unsized values such as strings, native path and C string views, and
slices. Fixed arrays and sequences can contain supported pinned owners.
An owning box is pinned in its existing allocation.
[Rust `Box::into_pin`](https://doc.rust-lang.org/std/boxed/struct.Box.html#method.into_pin)

Pinned owners can wrap [call-scoped references inside sequence rows](rust-borrowed-pointer-rows.md).

Run `node custom-test/rust-pin/run-views.js` to compare both compiler
modes, then run the saved `pin-views` executable in the probe's `dist/`
directory. It prints `42` and exits with status `42`.
