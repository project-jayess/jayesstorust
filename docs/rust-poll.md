# Rust poll states

Jayess can import Rust functions that accept and return `std::task::Poll<T>`
or `core::task::Poll<T>` for supported payload types. An imported alias
can also name the type. [Rust `Poll` API](https://doc.rust-lang.org/std/task/enum.Poll.html)

| Rust state | Jayess value |
| --- | --- |
| `Poll::Pending` | `null` |
| `Poll::Ready(value)` | `[value]` |
| `Poll::Ready(None)` for `Poll<Option<T>>` | `[null]` |

Check the outer value before reading the payload. For example, if an imported
function returns `Poll<String>`, check `state !== null` before reading
`state[0]`. Passing `null` sends a pending state. Passing a one-element fixed
array sends a ready state. The payload uses the regular Rust type checks and
conversions, including integer checks and lifting compatible tuple fields
into nullable slots.

Shared parameters borrow the converted state for the duration of the call.
Shared results copy the payload before returning to Jayess. Sequences of
poll states use the existing owned element conversions.
[`Option<Poll<T>>`](rust-option-presence.md) uses `null` for `None` and
`[null]` for `Some(Poll::Pending)`. Poll states are
ordinary data at the import boundary. Native async tasks use the
[Jayess async API](async-await.md).

Run `node custom-test/rust-poll/run.js` to compare generated Rust in both
compiler modes and run the native executable. The probe prints `42`, exits
with status `42`, and saves the executable in its `dist/` directory.
