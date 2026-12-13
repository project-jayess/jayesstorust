# Rust owning pointers in the standalone compiler

Import safe Rust functions using `Box<T>`, `Rc<T>`, `Arc<T>`,
`Pin<Box<T>>`, `Pin<Rc<T>>`, or `Pin<Arc<T>>` around supported
values. Use either Cargo signature discovery or an explicit signature.
An input is converted into a fresh Rust owner using the matching
constructor. A result is copied through a shared view of the pointee.

```rust
pub fn round_trip(value: std::pin::Pin<Box<[i16; 2]>>) -> Box<[i16; 2]> {
    Box::new(*value.as_ref().get_ref())
}
```

```js
import { round_trip } from "rust:pointers";

function main() {
  const [left, right] = round_trip([19, 23]);
  return left + right;
}
```

Pointer layers compose with supported scalars, nullable values, fixed
arrays, and vectors. The Jayess value represents the contents. Native
pointer identity and ownership stay in Rust. Returned string references
are copied while their Rust storage is valid.

`Option<Box<Option<T>>>` needs two distinct absence values, so it receives
a signature diagnostic. Shared Rust collection views can also appear
inside owning pointers.

Unsized `str`, `Path`, `OsStr`, and `CStr` owners take Jayess strings.
An embedded NUL in a C string input raises a Jayess error. The bridge
copies returned text from the owner and uses replacement characters for
non-UTF-8 path or C string bytes. Owning slices such as `Pin<Arc<[i16]>>`
take a Jayess array or sequence and return an immutable sequence. Owners
of `[u8]` use byte handles.
[Standalone collection views](standalone-rust-views.md) · [Standalone byte buffers](standalone-rust-bytes.md)

Run `node custom-test/standalone-rust-pointers/run.js` to compare source
generation and a native build. The executable prints `42` and is saved
under the probe's `dist/` directory.
Run `node custom-test/standalone-rust-unsized/run.js` to exercise text,
unsized slices, and borrowed views inside an owning slice.
