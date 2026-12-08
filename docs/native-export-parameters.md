# Parameter binding in shared-library exports

Use `exportParameters` with either file API when an exported Jayess function
uses destructuring, defaults, or a rest parameter. Each descriptor supplies
one native argument, even when a pattern binds several names. Jayess binds
them in source order, so a default expression can use earlier bindings.
Functions with only required identifier parameters default to `number`
parameters.

```js
function score({ base }, bonus = base, ...extras) {
  const [extra = 0] = extras;
  return base + bonus + extra;
}

export { score as scoreDefault, score as scoreWithExtra };
```

```js
import { compileFile, transpileFile } from "jayesstorust";

const options = {
  projectKind: "shared-library",
  exportParameters: {
    scoreDefault: [{ base: "number" }],
    scoreWithExtra: [{ base: "number" }, "number?", "number"],
  },
};

transpileFile("./library.js", "./temp/shared-source", options);
await compileFile("./library.js", "./temp/shared-native", options);
```

Each symbol has a fixed signature in `jayess.h`. The descriptor list can
omit trailing fixed parameters with defaults. `scoreDefault` always uses the
bonus default and gets an empty rest array. `scoreWithExtra` gets a
one-element rest array. Pass a `JayessOptionalNumber` with `present` set to
zero to use the bonus default, or set it to one to pass the number.

Run `node custom-test/shared-library-parameters/run.js` to compare the Rust,
Cargo manifest, and C header from both compiler modes and run a native host.
The host prints `42` after checking object and array patterns, omitted and
nullable defaults, and rest arguments. You can rerun the host beside its
shared library in `custom-test/shared-library-parameters/dist/`.
