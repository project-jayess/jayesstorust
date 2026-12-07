# Rust interior-mutability cells

Jayess maps Rust `RefCell<T>` to the Jayess representation of its supported owned content. Signature discovery accepts `RefCell`, `std::cell::RefCell`, and `core::cell::RefCell`.

Arguments construct a Rust cell around converted data. A shared `&RefCell<T>` parameter borrows a cell created for the call. Mutating that cell affects the Rust copy, and a caller can observe the updated content through an explicit return value.

An owned return consumes the cell and converts its content. A shared return, including an `Rc<RefCell<T>>`, copies the content while holding a checked read borrow. An active conflicting Rust borrow raises a catchable Jayess exception. Returned buffers and aggregates are independent of the Rust cell.

Run `node custom-test/rust-refcell/run.js` to verify both compiler modes, independent copies, and borrow conflict handling. The executable prints `42`.

Use [returned guard conversion](rust-borrow-guards.md) for functions that return `Ref` or `RefMut`.
