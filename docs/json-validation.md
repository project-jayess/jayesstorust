# JSON validation

`validate(text)` from `jayess:json` returns `null` for valid input or an object with `message`, `line`, and `column` for the first error. Lines and columns are one-based, and columns count Unicode scalar values. `isJsonText(text)` returns a boolean using the same validation rules.

The validator checks JSON delimiters, literals, numbers, and string escapes. It rejects numbers outside the finite range, unpaired surrogate escapes, and input nested more than 128 arrays or objects. Use [`parse`](json-parse.md) to read the values in a JSON document.

Run `node custom-test/json-validation/run.js` to verify both compiler modes and build the native probe. It prints `42` and saves the executable in `custom-test/json-validation/dist/`.
