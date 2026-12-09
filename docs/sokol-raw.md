# Raw Sokol graphics SDK

Import `jayess:sokol/raw` to call the bundled Sokol graphics SDK directly. This module uses the SDK's headless dummy backend for native validation. The managed module provides the window-backed GPU API. [Managed Sokol](sokol.md)

```js
import * as raw from "jayess:sokol/raw";

function main() {
  raw.sgSetup();
  const buffer = raw.sgMakeBuffer(64);
  raw.sgBeginPass({ width: 32, height: 32 });
  raw.sgEndPass();
  raw.sgCommit();
  raw.sgDestroyBuffer(buffer);
  raw.sgShutdown();
  return 0;
}
```

Keep raw operations on the initializing thread. Buffer IDs belong to the active SDK session. `sgQueryBackend()` queries the compiled SDK backend and `sgBufferValid(id)` checks a buffer's state.

`sdkInfo()` reports the pinned upstream revision `eed75175c077f83893786d27bd9b24567c0d79b5` and its Zlib license. Generated raw SDK projects include the original header and license, a C adapter, and a Cargo build script. A native C compiler is required for `compileFile()`. `transpileFile()` emits those files without invoking Cargo. [Sokol source](https://github.com/floooh/sokol) · [Pinned license](https://github.com/floooh/sokol/blob/eed75175c077f83893786d27bd9b24567c0d79b5/LICENSE)

Run `node custom-test/sokol-raw/run.js` to build a probe for setup, pass submission, and resource teardown.
