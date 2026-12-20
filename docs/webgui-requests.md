# WebGUI requests and replies

Register a handler on the window returned by `open`, `load`, or `loadDir`.
The handler receives a job name and a string payload. Its returned string
resolves the page's request.

```js
import { loadDir } from "jayess:webgui";

function main() {
  const window = loadDir("./site");
  window.onRequest((job, payload) => {
    if (job === "greet") {
      window.run(`document.title = "Greeting sent";`);
      return `Hello, ${payload}!`;
    }
    return "Unknown job.";
  });
  return 0;
}
```

Page JavaScript can await the reply in a click handler or other browser event.

```js
const reply = await window.jayess.request("greet", "Victor");
document.querySelector("#status").textContent = reply;
```

Jobs run synchronously on the native window thread. The payload defaults
to an empty string. A handler failure or a missing handler rejects the
page's promise. Each call to `onRequest` replaces the previous handler
and returns whether the window accepted it.

The bridge is available to the top-level page at the packaged origin or
the original HTTP(S) origin passed to `open`. Choose an origin you trust
to call the jobs you expose. `window.run(script)` can also publish native
updates from timers and callbacks independently of page requests.

[WebGUI launch and packaging](webgui.md)
