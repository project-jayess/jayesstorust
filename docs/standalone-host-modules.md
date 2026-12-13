# Host metadata and query strings in the standalone compiler

`jayess:process` reads arguments, the working directory, and environment
variables. `jayess:os` supplies target platform and architecture names,
directory and hostname lookups, and line endings. Values returned as text
use UTF-8. [Process metadata](process.md) · [OS metadata](os.md)

`jayess:system` reuses the process metadata and can set a status for normal
termination. Immediate `process.exit` and unhandled exceptions keep their
own status behavior. [System helpers](system.md)

`jayess:querystring` parses form-style percent escapes into a mutable
string-valued object. Serialization sorts keys. Updating an entry keeps
the original handle, so aliases see the change. [Query strings](querystring.md)

```js
import { getEnv } from "jayess:process";
import { platform } from "jayess:os";
import { exitCode } from "jayess:system";
import { parse, set, stringify } from "jayess:querystring";
import { print } from "jayess:console";

function main() {
  const fields = parse(getEnv("JAYESS_OPTIONS") ?? "size=42");
  set(fields, "platform", platform());
  print(stringify(fields));
  exitCode(42);
}
```

The `run-standalone.js` runners under `custom-test/process-metadata`,
`custom-test/os`, `custom-test/system`, and `custom-test/querystring` build
and run native probes. Executables are saved in each probe's `dist/` directory.
