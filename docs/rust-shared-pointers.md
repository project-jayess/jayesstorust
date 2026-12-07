# Rust shared pointers

Rust `Rc<T>` and `Arc<T>` map to the Jayess representation of their supported owned content. This includes scalars, fixed aggregates, sequences, and supported options. Signature discovery accepts both the short names and the qualified names `std::rc::Rc` and `std::sync::Arc`.

Input values are converted into Rust-owned storage. Returned content is copied into Jayess values while the Rust pointer is alive. Two returned Rust pointers to the same tuple produce independent Jayess arrays. The reference count and pointer identity stay on the Rust side.

Parameters such as `&Rc<T>` and `Option<&Arc<T>>` borrow a temporary
pointer for the call. A borrowed return copies the pointed-to value before
the temporary is dropped. Signature discovery also accepts the
`alloc::rc::Rc` and `alloc::sync::Arc` spellings.

`Rc<str>` and `Arc<str>` map to strings. Shared slice pointers map to the same values as other Rust slices, including byte handles for `Rc<[u8]>` and `Arc<[u8]>`. Pointer contents use supported owned types. Rust references inside the pointer are outside signature discovery.

Rust vectors, slices, and boxed slices can contain supported `Rc<T>`,
`Arc<T>`, or `Box<T>` elements. Each element is converted separately.
For example, `Vec<Arc<[u8]>>` maps to a sequence of byte buffers and
`&[Option<Box<String>>]` maps to a sequence of nullable strings.

Run `node custom-test/rust-shared-pointers/run.js` to verify tuple independence, nullable inputs, UTF-8, and byte copies. The probe prints `42` and saves its executable under `custom-test/rust-shared-pointers/dist`.
