# Resizable arrays in shared libraries

Use `{ $vector: "number" }` in `exportParameters` to receive a resizable
Jayess array from a native sequence descriptor. The compiler copies the
input elements into a fresh array. Operations such as `array.push` affect
the Jayess array and leave the caller's memory unchanged.

Returning a resizable array gives the caller an owned sequence of its
current contents. The generated C layouts and release functions are the
same as for immutable sequences with the same element type. The
`$vector` descriptor also accepts supported nested and nullable shapes.

Run `node custom-test/shared-library-buffers/run.js` to verify both
compiler modes and exercise a native call that appends an element and
releases the returned array.
