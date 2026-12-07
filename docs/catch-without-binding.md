# Catch handlers without a binding

Use `catch (error) { ... }` to read the thrown string or `catch { ... }` when recovery does not need the error value. Both forms work in ordinary functions and [generators](generator-yields.md). A generator handler and its `finally` block can each suspend at a yield.

Run `node custom-test/catch-without-binding/run.js` to build a native probe for ordinary and generator handlers. The probe prints `42` and copies the executable into `custom-test/catch-without-binding/dist`.
