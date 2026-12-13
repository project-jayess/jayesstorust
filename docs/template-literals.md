# Template literals

Backticks create a string with optional `${expression}` substitutions.
Use them to combine literal text with strings, numbers, booleans, or null.
Each substitution runs once, from left to right. Nested templates and
ordinary expressions are valid inside substitutions. Numbers use the
same text formatting as console output. Null renders as `null`.

```js
const user = { name: "Victor", active: false };
const message = `Hello ${user.name}, active: ${user.active}`;
```

Raw newlines are preserved, with CRLF and CR normalized to LF. Standard
Jayess string escapes apply. Escape a backtick as `` \` `` and an interpolation
opener as `\${` to include them as text. A backslash followed by a newline
continues the template on the next source line without inserting a newline.
Ordinary quoted strings keep literal braces. The compiler reports an error
for tagged templates or interpolations that can produce aggregates or
other non-scalar values.

Run `node custom-test/template-literals/run.js` to compare transpile-only
output with a native build. The executable prints `answer: 42` and is
saved under `custom-test/template-literals/dist/`.

Run `node custom-test/template-literals/run-standalone.js` to build the same
probe through the standalone compiler library.
