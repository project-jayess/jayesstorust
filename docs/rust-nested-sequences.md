# Nested Rust sequences

`Vec<Vec<i16>>` maps to a Jayess sequence of numeric sequences. Pass fixed arrays, resizable arrays, or sequences with compatible nested values. Rows can have different lengths and can be empty. `Vec<u8>` continues to map to a byte handle when used as a row.

An outer borrowed slice such as `&[Vec<i16>]` borrows a temporary converted from the Jayess argument. A borrowed result is copied before those temporaries are dropped. Nested rows use owned Rust containers. An optional owned row such as `Option<Vec<String>>` can represent a missing row with `null`.

Run `node custom-test/rust-nested-sequences/run.js` to check ragged numeric rows, copied borrowed slices, and nullable UTF-8 rows in a boxed slice. The probe prints `42` and saves its executable under `custom-test/rust-nested-sequences/dist`.
