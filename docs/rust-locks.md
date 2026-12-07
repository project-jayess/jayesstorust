# Rust mutexes and read-write locks

Jayess imports Rust crate functions that use `Mutex<T>` or `RwLock<T>`
around supported owned values. Signatures can use the short names or
the `std::sync` paths.

Arguments create a Rust lock around converted data. Shared parameters borrow
that temporary lock for the call. Rust changes to its contents can be passed
back through the function's return value.

An owned result consumes the lock and converts the contents. A shared result,
including a lock returned through `Arc`, copies the contents while holding a
nonblocking read guard. A busy or poisoned shared lock raises a catchable
Jayess exception. A poisoned owned result also raises a catchable exception.

Run `node custom-test/rust-locks/run.js` to verify the conversion and both
error paths. The executable prints `42` on success.

Rust functions that return the guard itself use [returned guard conversion](rust-borrow-guards.md).
