# HTTP replies and native windows in generator completions

Use `completion(iterator, example)` to retrieve an HTTP reply or native
window returned by a generator. The example can be the handle itself or
a matching record containing the handle. The completion shares the
original handle, so changes made during yielding cleanup are visible
after the iterator finishes.

Inside an HTTP handler, a generator can prepare the response and return
its reply handle. The handler can exhaust the generator, read the reply
from its completion, and send the response. Headers set by the generator
are included when dispatch writes the response.

A window retrieved from completion shares its close state, event queue,
and registered callbacks with the original window. Dispatching events
through the retrieved handle calls the same listeners.

Stored HTTP body producers and window callbacks still require cycle-safe
captures. A callback that captures the generator retaining the handle is
rejected.

Run these probes from the repository root. Each compares transpile-only
output with its native build and runs an executable that prints `42`.
The window probe requires a desktop session.

```powershell
node custom-test/generator-http-reply-completion/run.js
node custom-test/generator-window-completion/run.js
```
