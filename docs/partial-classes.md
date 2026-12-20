# Partial classes

Declare a named class with `partial(class Name { ... });` to split its members
across declarations. Jayess assembles the parts into one class before it
checks fields, methods, and constructors. The parts can share `#private`
members and the same `this` receiver.

Each project class has one owning module. Declare a part in that module,
then use normal imports to access the class elsewhere. The remaining parts
can live in any configured source directory.

```js
// src/test.js
export partial(class Test {
  #message = "Hello from Jayess";
});

// lib/messages/greeting.js
partial(class Test {
  hello() { return this.#message; }
});

// src/main.js
import { Test } from "./test.js";
import { print } from "jayess:console";

function main() {
  const test = new Test();
  print(test.hello());
}
```

## Source directories

Set `jayess.dirs` in `package.json` to discover `.js` files recursively.

```json
{
  "name": "viewer",
  "version": "1.2.3",
  "jayess": {
    "icon": "assets/viewer.png",
    "dirs": ["src", "lib"]
  }
}
```

Paths in the manifest are relative to its directory. Both file APIs discover
the nearest manifest above the entry. Pass `dirs` directly to override the
manifest, with paths relative to the caller's working directory. An empty
array limits merging to parts in the same module.

```js
import { transpileFile, compileFile } from "jayesstorust";

const options = { dirs: ["src", "lib"] };
transpileFile("src/main.js", "temp/viewer-rust", options);
await compileFile("src/main.js", "temp/viewer-native", options);
```

`transpile(source)` merges parts in the supplied string. Pass `{ dirs }`
or `{ packageJson: "./package.json" }` to let it read additional parts for
that module. Pass the real `filename` if the supplied source replaces a file
in those directories. Use a file API when the owning module has local imports.

## How parts combine

- Parts use the owning module's imports and bindings. Discovery contributes
  class members only. A file's other code runs through the normal module graph.
- Parts in the owning module come first in source order. Other parts follow
  the order of `dirs` and sorted traversal within each root. Overlapping
  directories contribute each file once.
- The merged class permits one constructor and one base class. The compiler
  reports duplicate members and conflicting bases at the contributing part.
- Discovery skips symbolic links, `.git`, and `node_modules`. Third-party
  packages keep their own module scope.

Run `node custom-test/partial-classes/run.js` from this checkout. It verifies
the generated Rust and builds an executable under `custom-test/partial-classes/dist/`
that prints `42`.
