# Byte buffers

`jayess:buffer` uses the same mutable byte handles as `jayess:bytes`. `create(size)` allocates a zero-filled buffer, and `length(buffer)` returns its size in bytes. `fromBytes(bytes)` and `toBytes(buffer)` return aliases to the same storage.

`read(buffer, offset, size)` copies the requested range into a new byte handle. `write(buffer, offset, bytes)` copies bytes into the existing buffer and returns that same handle. Sizes and offsets must be nonnegative whole numbers, and the entire range must fit. An invalid write raises a catchable exception before modifying the buffer.

`concat(buffers)` copies an array of byte handles into a new buffer in input order. An empty array produces an empty buffer.

Run `node custom-test/buffer/run.js` to verify transpile-only output and build the native probe. It prints `42` and saves the executable in `custom-test/buffer/dist/`.
