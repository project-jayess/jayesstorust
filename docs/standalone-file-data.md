# File data and byte buffers in the standalone compiler

`jayess:fs` provides synchronous and deferred text and binary reads,
writes, and appends. The `Sync` functions return directly. The task
forms run when consumed and use the current contents of their byte
handles. `jayess:fs/background` starts the same six data operations on
native workers and copies writable byte inputs at the call site.

```js
import { fromArray, set } from "jayess:bytes";
import { writeBytesSync, readBytesSync } from "jayess:fs";
import { appendBytes } from "jayess:fs/background";
import { waitSync } from "jayess:async";

function createSample(path) {
  writeBytesSync(path, fromArray([255, 0]));
  const chunk = fromArray([42]);
  const pending = appendBytes(path, chunk);
  set(chunk, 0, 7);
  waitSync(pending);
  return readBytesSync(path);
}
```

`createSample` returns the bytes `FF 00 2A`. File writes create or replace
the file. Appends preserve existing bytes and create a missing file.
The parent directory must exist. I/O errors raise catchable Jayess
exceptions, and text reads require valid UTF-8.

`jayess:buffer` shares storage with `jayess:bytes`. Its conversions
preserve identity, reads copy ranges, and writes validate the range before
changing the buffer. `jayess:encoding` exports Base64, hex, ASCII,
UTF-16LE, and URI percent codecs. [Buffers](buffer.md) · [Byte operations](byte-operations.md) · [Encoding](encoding.md)

Run `node custom-test/standalone-file-data/run.js` to compare the build
modes and save the executable in `custom-test/standalone-file-data/dist/`.
It prints `42` and writes its sample files under `temp/standalone-file-data/`
by default. Pass a directory as its first argument to choose another
location.
