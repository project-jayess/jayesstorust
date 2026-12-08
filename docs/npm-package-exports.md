# npm package export patterns and fallback sources

Jayess resolves an installed npm package through its `package.json`
at transpile time. A package can publish exact export keys and use a
single `*` in a subpath key to expose a family of modules. The package
metadata syntax follows the Node.js format for subpath patterns. [Node.js package exports](https://nodejs.org/api/packages.html#subpath-patterns)

```json
{
  "name": "@example/math",
  "exports": {
    ".": {
      "jayess": ["./generated/index.jayess", "./src/index.jayess"],
      "default": "./dist/index.mjs"
    },
    "./operations/*.js": "./src/operations/*.jayess",
    "./operations/internal/*": null
  }
}
```

```js
import { add } from "@example/math/operations/add.js";

function main() {
  return add(19, 23);
}
```

An exact key wins over any pattern. If several patterns match, Jayess
selects the longest prefix before `*`, then the longest suffix after
it. The captured part can include subdirectories and replaces each `*`
in the target. An exact or patterned `null` entry blocks that export.

Within the selected export, Jayess tries conditions in `jayess`,
`import`, `default` order and uses the first condition that supplies
targets. An array in that condition lists source candidates in order.
Missing files and unsupported extensions advance to the next candidate
in the array. Once a source file is found, a syntax error in that file
is reported at its own location. Export targets begin with `./` and
resolve inside the installed package directory.

Run `node custom-test/npm-package-exports/run.js` to stage the example
package under `temp/`, compare both compiler modes, and build the
executable in `custom-test/npm-package-exports/dist/`. The probe prints
`42` after checking exact keys, pattern precedence, and fallback order.
