# Rust sequences of fixed aggregates

Rust vectors, shared slices, and boxed slices can contain owned tuples or fixed-size arrays. For example, `Vec<(String, i16)>` maps to an immutable Jayess sequence of two-slot arrays. Pass a fixed array, resizable array, or sequence with the matching row shape. Returned sequences support destructuring in `for...of`.

`Option<T>` can wrap a row or a supported field. `Box<[Option<[i16; 2]>]>`, for example, accepts two-element numeric arrays and null elements. Rust receives converted copies of Jayess input rows. Borrowed results are copied to independent Jayess storage before Rust call temporaries are dropped. Aggregate sequence elements use owned scalar leaves, including strings. References inside the rows remain outside this interface.

Fixed byte arrays can also appear as sequence items or fields inside rows.
For example, `&[Option<[u8; 2]>]` maps to nullable Jayess byte buffers.
The compiler checks each present buffer's length when converting arguments,
and a returned buffer is an independent copy.

Run `node custom-test/rust-aggregate-sequences/run.js` to verify owned tuple
vectors, borrowed slices, and optional fixed arrays. The probe prints `42`
and copies its native executable to `custom-test/rust-aggregate-sequences/dist`.
