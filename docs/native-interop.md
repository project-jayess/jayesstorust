# Native interop

## Import a Rust crate

Use an explicit named import:

```js
// Jayess source
import { multiply } from "rust:probe-math";
function main() {
  return multiply(6, 7);
}
```

```toml
[dependencies]
probe-math = { path = "./native" }
```

```js
await compileFile("src/main.js", "out/native", { cargoManifest: "./Cargo.toml" });
transpileFile("src/main.js", "out/source", { cargoManifest: "./Cargo.toml" });
```

Omit `cargoManifest` to discover the nearest `Cargo.toml` above the Jayess entry file. Explicit manifest paths resolve from the Node.js working directory. Local dependency paths resolve from the Cargo manifest itself. Only reachable crate calls add dependencies to the generated Cargo project.

The compiler discovers supported direct public functions defined in the crate's library entry file. `compileFile()` asks Cargo to resolve unlocked registry ranges and missing crate sources before building, then pins the version it inspected. `transpileFile()` reads sources already in the local cache without invoking Cargo, using an exact version or an unambiguous version in the manifest's sibling `Cargo.lock`. Re-exports, macro-generated functions, and workspace-inherited dependencies remain outside signature discovery.

| Rust signature type | Jayess conversion |
| --- | --- |
| `f64` and `bool` | Number and boolean values pass by value. |
| [`f32`](rust-f32-interop.md) | Jayess numbers convert using Rust floating-point rounding on input and widen on return. |
| [Fixed-width and pointer-sized integers](rust-integer-interop.md) | Jayess numbers with checked input conversion and safe-range checks on wide results. |
| `String` | A string argument is copied into an owned Rust `String`. A returned `String` becomes a Jayess string. |
| [`char`](rust-char-interop.md) | A Jayess string containing one Unicode scalar value. |
| `&str` | A string argument is borrowed for the call. A borrowed return is copied into Jayess-owned storage before temporary inputs are dropped. |
| `&'static str` | Supported as a return type and copied into Jayess-owned storage. |
| `()` or omitted return type | A unit return becomes `null`. |
| `Option<T>` | A nullable Jayess value. `None` maps to `null`, and `Some` uses the payload conversion for `T`, with a fixed array if the payload can also be `null`. |

Run `node custom-test/rust-scalar-interop/run.js` to verify these conversions in a native executable.

For `Option<T>`, pass a compatible payload or `null`. The same string ownership rules apply inside an option. [Nested options and `Option<()>`](rust-option-presence.md) use a one-element fixed array to preserve `Some` when its payload can also be `null`. Run `node custom-test/rust-scalar-interop/run-optional.js` to verify the scalar conversions.

[Shared option references](rust-borrowed-options.md) use the same layouts with call-scoped argument storage and copied results.

## Binary buffers

Use [mutable byte buffers](rust-mutable-bytes.md) to pass Jayess bytes to Rust functions that update or resize them in place.

`Vec<u8>` and `&[u8]` map to a [Jayess byte handle](filesystem-binary.md), including inside `Option<T>`. Jayess copies a `Vec<u8>` argument and borrows a slice argument for the call. Arguments finish evaluating before slice borrows begin. A returned vector becomes a new byte handle, and a returned slice is copied before the borrow ends. Static slices are also supported as return values. These conversions preserve raw bytes.

Run `node custom-test/rust-scalar-interop/run-bytes.js` to verify byte ownership and argument evaluation order.

## Scalar sequences

Rust `Vec<f64>`, `Vec<bool>`, `&[f64]`, and `&[bool]` map to immutable Jayess sequences. At the call site, you can also pass a fixed or resizable array of the matching element type. The compiler takes a snapshot after all arguments have evaluated. A vector argument passes owned elements, a slice argument borrows them for the call, and a returned slice is copied before the borrow ends. Static slices are supported as returns. These types also work inside Rust options. Iterate returned sequences with `for...of`.

Run `node custom-test/rust-scalar-interop/run-sequences.js` to verify numeric vectors, borrowed slices, and optional boolean slices.

`Vec<String>` and `&[String]` map to sequences of Jayess strings. Pass a sequence or a fixed or resizable array of strings. The compiler copies each input into a Rust `String` and keeps the backing vector alive for a slice argument. Returned strings are transferred into independent Jayess storage, including when the Rust result borrows an input. These types also work in options. Run `node custom-test/rust-string-sequences/run.js` to verify UTF-8 and ownership.

`Vec<&str>` and `&[&str]` use the same Jayess sequence type. The Rust call borrows the original string contents, and Jayess copies each returned reference into its own string storage. Static string references in vectors and slices are supported as returns.

Vectors and slices can also contain `Option<T>` elements for the supported number, boolean, and string types. A missing element becomes `null`, and an outer Rust option still controls whether the entire sequence is present. Inputs can combine compatible values and nulls in fixed arrays, or use resizable arrays and sequences of compatible elements. Run `node custom-test/rust-optional-sequences/run.js` to verify optional elements, UTF-8, and ownership.

See [Rust sequences of fixed aggregates](rust-aggregate-sequences.md) for vectors and slices containing tuples or fixed arrays.
See [borrowed Rust input rows](rust-borrowed-input-rows.md) for call-scoped shared references inside those aggregates.
See [returned Rust rows](rust-result-rows.md) for borrowed fields and fallible elements.

See [nested Rust sequences](rust-nested-sequences.md) for ragged vectors, borrowed outer slices, and optional rows.

## Shared references to scalars and owned collections

Shared references to numeric, boolean, and character scalars use the same Jayess values as their by-value forms. The compiler constructs and checks the input before borrowing it for the call, and reads the returned scalar before temporary storage drops. Run `node custom-test/rust-borrowed-scalars/run.js` to verify nullable and static references and integer range errors.

`&String` and `&Vec<T>` use the same Jayess types as `String` and `Vec<T>`. The compiler builds temporary Rust storage for inputs and holds it through the call. Returned references are copied into independent Jayess values. These conversions work inside supported options, and return signatures can spell the reference as `'static`. Mutable references remain outside this interface.

Run `node custom-test/rust-owned-borrows/run.js` to verify string, integer-vector, and byte-vector borrows.

See [Rust shared pointers](rust-shared-pointers.md) for `Rc<T>` and `Arc<T>` imports with owned contents.

## Recoverable Rust errors

Imported Rust functions can return `Result<T, E>` for supported return types, including unit and options. Jayess converts `Ok(value)` using the ordinary return rules and throws the display text from `Err(error)`. Jayess code can catch it with `try/catch`.

Use a checked variant record to pass `Result<T, E>` into an imported Rust function. [Rust `Result` parameters](rust-result-parameters.md)

Recognized error types include `String`, `&str`, `&'static str`, `Box<str>`, `std::io::Error`, and `Box<dyn std::error::Error>` with optional `Send` and `Sync` bounds. Qualified `std::io::Result<T>` is also recognized. Results can appear inside supported return wrappers, such as a tuple field or an option. Signature discovery recognizes these spellings directly.

Collections can also return [fallible entries and borrowed fields](rust-fallible-collections.md).

Run `node custom-test/rust-scalar-interop/run-result.js` to verify successful returns, `Ok(None)`, and recoverable errors.

Run `node custom-test/rust-recoverable-errors/run.js` to verify I/O errors, boxed errors, and nested results.

## Tuples

[Const-generic Rust functions](rust-const-functions.md) can infer `usize`
array dimensions from fixed Jayess arguments before generating the call.

Shared tuple references such as `&(String, Option<i16>)` use the same fixed Jayess arrays as owned tuples. Inputs borrow temporary Rust tuples for the call. Returned tuples copy their supported fields recursively into Jayess storage. A shared return cannot transfer ownership of iterator fields. Run `node custom-test/rust-borrowed-tuples/run.js` to verify nullable borrows, nested fields, and copy independence.

An imported Rust function can return a tuple of supported values. Jayess receives a fixed array in tuple order and can destructure it. Nested tuples become nested arrays. `Option<(...)>` produces a nullable array, and `Result<(...), String>` uses the string error rules above. Borrowed return elements are copied before temporary inputs are dropped.

For a tuple parameter, pass a fixed Jayess array with matching element types and nesting. A tuple element of type `Option<T>` takes a nullable value of that type. For an optional tuple parameter, pass either a matching array or `null`. A missing tuple and a present tuple with a missing field remain distinct. The compiler evaluates all Jayess arguments before borrowing tuple elements and keeps those borrows alive through the call.

Run `node custom-test/rust-scalar-interop/run-tuple.js` to verify nested tuples, a borrowed slice, and optional and fallible returns.

Run `node custom-test/rust-scalar-interop/run-tuple-arguments.js` to verify nested tuple parameters and borrow order.

Run `node custom-test/rust-scalar-interop/run-optional-tuple-arguments.js` to verify optional tuples with nested optional fields and borrowed byte slices.

### Fixed-size Rust arrays

Rust `[T; N]` maps to a fixed Jayess array with exactly `N` slots. The compiler supports decimal lengths from 0 through 32 for `f32`, `f64`, `bool`, `String`, `&str`, and the supported [integer types](rust-integer-interop.md) except `u8`, which uses byte handles as described below. Arguments must match the length and element type. Returned borrowed strings are copied into Jayess storage.

Fixed-size arrays can appear in tuples, options, and successful results. Run `node custom-test/rust-fixed-arrays/run.js` to validate source-only emission, compile the sample, and place the executable in its `dist` directory.

Shared references `&[T; N]` use the same Jayess array shape. The compiler builds temporary Rust storage after evaluating the Jayess arguments, then keeps it alive through the call. A borrowed return is copied into independent Jayess storage before the temporaries drop. Return signatures can use `&'static [T; N]`. Input borrows are call-scoped and read-only.

Run `node custom-test/rust-borrowed-arrays/run.js` to verify optional shared borrows, UTF-8 returns, and array independence.

Nested fixed-size arrays such as `[[f64; 2]; 3]` map to nested Jayess arrays with the same dimensions. The outer array can be owned or shared by reference, and inner arrays are stored by value in Rust. The compiler limits each dimension to 32 and caps the combined expansion of outer and inner slots at 256. Empty dimensions count as one when calculating this limit.

Run `node custom-test/rust-nested-arrays/run.js` to verify an owned matrix transformation and an optional borrowed UTF-8 matrix.

Rust `[u8; N]` and `&[u8; N]` map to Jayess byte handles. The length must be a decimal literal in the Rust signature. Once all call arguments have evaluated, the compiler checks the buffer length and throws a catchable string on mismatch. Owned parameters copy the bytes, shared parameters borrow them for the call, and both forms return independent byte handles. Static borrows are supported for returns. Run `node custom-test/rust-fixed-bytes/run.js` to verify binary data, optional arguments, and length errors.

Existing `rustCrates` API options and automatically found legacy `jayess.json` declarations still work. Pass `cargoManifest` to select the Cargo project explicitly.

Installed Jayess npm packages can declare their own Rust imports in a package-root `Cargo.toml`. See [publishing Rust-backed Jayess packages](npm-native-packages.md) for layout and registry cache requirements.

## Boxed Rust values

`Box<T>` maps to the same Jayess type as its supported sized inner type. The compiler allocates the box for an input and extracts the inner value from a returned box. A boxed reference uses a call-scoped borrow on input and is copied on return. Both `Box<Option<T>>` and `Option<Box<T>>` work when the inner value has a supported nullable representation.

Run `node custom-test/rust-boxed-values/run.js` to verify a boxed tuple, optional vectors and numbers, and a borrowed UTF-8 string.

`Box<str>` maps to a Jayess string and `Box<[u8]>` maps to a byte handle. Other supported `Box<[T]>` types follow the vector rules for numbers, booleans, and strings, including nullable elements. Input buffers are copied into Rust-owned storage, so changes to the boxed buffer stay independent of the original Jayess value. Run `node custom-test/rust-boxed-slices/run.js` to verify these conversions.

## Iterators

Owned Rust iterators can return [lazy handles](rust-iterator-handles.md) to Jayess for consumption with `for...of`.

See [Rust poll states](rust-poll.md) for importing `Poll<T>` parameters and returns.

See [Rust `ControlFlow` and `Bound`](rust-payload-enums.md) for importing typed variants with payloads.

See [Rust unit values](rust-unit.md) for arrays and collections whose entries are all `null`.

## Export a shared library

Pass `{ projectKind: "shared-library" }` to either file API. Jayess function exports with C identifiers become named C ABI symbols. Parameters default to C `double`. Set `exportParameters` by exported name to explicitly select `number` or `boolean` parameters. Boolean parameters use `uint8_t`, where zero means false and any nonzero value means true. `compileFile()` builds a Cargo `cdylib` and returns its absolute `libraryPath`.

| Jayess return type | C return type |
| --- | --- |
| Number | `double` |
| Boolean | `uint8_t`, with 0 for false and 1 for true |
| Null | `void` |
| Number or null | `JayessOptionalNumber` |
| Boolean or null | `JayessOptionalBoolean` |

```c
#include <stdint.h>
typedef struct { uint8_t present; double value; } JayessOptionalNumber;
typedef struct { uint8_t present; uint8_t value; } JayessOptionalBoolean;
```

Optional returns use `present = 1` for a value and `present = 0` for null. The value field is zero when absent. Use the platform's normal C struct layout.

To accept these same structs as parameters, declare `"number?"` or `"boolean?"` in `exportParameters`. On input, a zero presence flag means null and the payload is ignored. A nonzero flag passes the value through.

Fixed arrays and records with supported field types can be returned by value. The compiler generates a C-compatible struct named `JayessReturn_<export>`. Fields are named `item_0`, `item_1`, and so on, in array or record field order. Nested aggregates use nested structs in the same positional order. The generated header describes each layout. The probe's `pair` export has this layout.

```c
typedef struct {
    double item_0;
    uint8_t item_1;
    JayessOptionalNumber item_2;
} JayessReturn_pair;
JayessReturn_pair pair(double value);
```

Use arrays and records of type descriptors in `exportParameters` to accept fixed aggregates by value. For example, `{ summarize: [{ data: ["number", { enabled: "boolean" }], extra: "number?" }] }` declares one record parameter. The C struct uses positional fields in descriptor order, with nested structs for nested shapes. The wrapper reconstructs the Jayess arrays and records before calling the function.

Wrap an aggregate parameter descriptor in `{ $nullable: shape }` to accept either the aggregate or `null`. A return type inferred as an aggregate or null uses the same layout: a `uint8_t present` field followed by the aggregate struct in `value`. This also works for nullable aggregates nested inside another fixed shape. An absent input ignores the payload, and an absent return zero-initializes its payload fields.

Run `node custom-test/shared-library/run.js` to build a native host and verify scalar, optional, and fixed-array exports. The host in `dist/` can load the adjacent library when launched directly.

Both file APIs write `jayess.h` alongside the shared-library project's `Cargo.toml` and return its absolute `headerPath`. Include the generated header from C or C++ for function prototypes and aggregate layouts. Export names must be usable as identifiers in both languages. The manual probe copies the header beside the built library and host.

See [shared-library parameter binding](native-export-parameters.md) for destructured parameters, defaults, and fixed native signatures for rest parameters.

See [fixed-width C integers](native-export-integers.md) for explicit integer parameters and checked return layouts.

See [shared-library strings and bytes](native-export-buffers.md) for pointer-and-length parameters, owned results, and the generated release function.

See [shared-library numeric and boolean sequences](native-export-sequences.md) for typed views, owned results, and nullable sequence descriptors.

See [shared-library null and empty shapes](native-export-unit.md) for placeholder bytes, presence flags, and null sequences.

See [recoverable shared-library calls](native-export-status.md) for an opt-in status ABI that reports exceptions to a native caller.
