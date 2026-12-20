# Standalone compiler options

Pass an options record to `transpileFile()` or `compileFile()`. A direct
option takes precedence over the corresponding setting in the selected
package's `jayess` object.

| Option | Behavior |
| --- | --- |
| `filename` | Sets the entry label used by diagnostics. The real source path still determines imports and package ownership. |
| `console` | Set to `false` to launch a Windows executable without a console window. The default is `true`. |
| `dirs` | Searches each directory recursively for `.js` class parts. Direct paths resolve from the caller's working directory. Paths from `jayess.dirs` resolve from the package manifest. |
| `rustCrates` | Supplies the project Rust declarations. Direct paths resolve from the caller's working directory. Paths from `jayess.rustCrates` resolve from the package manifest. |
| `versionedArtifacts` | Controls whether the native artifact name includes the package version. The default is `true`. |

```js
import { compileFile, transpileFile } from "jayesstorust";

const options = {
  filename: "calculator.jay",
  packageJson: "apps/calculator/package.json",
  versionedArtifacts: false,
};

const source = transpileFile("apps/calculator/main.js", "temp/calculator-rust", options);
const native = compileFile("apps/calculator/main.js", "temp/calculator-native", options);
```

Use `transpile(source, { filename: "snippet.jay" })` to label diagnostics
from an in-memory source. Pass `{ dirs }` or `{ packageJson }` explicitly to
include parts from project directories in that source. [Partial classes](partial-classes.md)

Run `node custom-test/standalone-project-options/run.js`. It compares the
generated projects, exercises a direct Rust crate declaration, and saves
the executable under the probe's `dist/` directory.
[Project settings](project-settings.md) · [Cargo dependencies](standalone-cargo.md)
