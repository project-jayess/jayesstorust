# Paths in fixed-size Rust arrays

Rust fixed-size arrays of supported path types map to fixed Jayess
arrays of strings. The length is part of the type. For example,
`[PathBuf; 2]` takes a two-slot Jayess array, and `Vec<[PathBuf; 2]>`
takes a compatible sequence, resizable array, or fixed array of
two-slot rows.

A direct fixed-array parameter can also contain `&Path` elements.
The generated code keeps their backing strings alive through the
call and copies path text from returned arrays. Nullable slots,
optional shared array parameters, and static borrowed path results
follow the existing fixed-array conversion rules. A slot mapped
from `Option<&Path>` must have a nullable string type at the call site.

Sequences of fixed path arrays use owned path elements. Mutable
references to non-byte arrays remain unsupported.

Run `node custom-test/rust-path-interop/run-fixed-arrays.js` to check
both compiler modes and run the executable. The probe checks a
nullable borrowed pair, owned pairs in a vector, and static path
results. It prints `42`.
