# Mutable Rust byte buffers

Pass a Jayess byte handle to a Rust parameter of type `&mut [u8]` or `&mut Vec<u8>`, including inside an option. A mutable slice can change existing bytes. A mutable vector can also change the length. Updates are visible through all Jayess aliases, including when the Rust function returns an error.

The compiler evaluates all Jayess arguments before borrowing their buffers. An exclusive borrow that overlaps another borrow of the same buffer throws a catchable string before Rust executes the call. These borrows end when the call finishes or unwinds.

`&mut [u8; N]` uses the same exclusive borrow and checks that the buffer contains exactly `N` bytes before calling Rust. A mutable byte reference returned by Rust, including a slice or fixed array, is copied into an independent Jayess byte handle before the borrow ends.

Run `node custom-test/rust-mutable-bytes/run.js` to verify in-place writes, resizing, argument evaluation order, alias conflicts, and mutation before an error.

Run `node custom-test/rust-mutable-fixed-bytes/run.js` to verify nullable fixed-buffer borrows, length errors, and copies of returned views.
