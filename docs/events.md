# Events

`jayess:events` provides synchronous named events. Emitter aliases share registrations.

| Function | Result |
| --- | --- |
| `create(...examples)` | Creates an empty emitter. The example values determine the payload types and order. Call `create()` for events without payloads. |
| `on(emitter, name, callback)` | Registers a persistent listener and returns the emitter. |
| `once(emitter, name, callback)` | Registers a one-shot listener and returns the emitter. |
| `off(emitter, name, callback)` | Removes every matching registration and returns the count. Keep a reference to the original callback to remove it. |
| `emit(emitter, name, ...payload)` | Forwards the payload to matching listeners in registration order and returns the count. |
| `listenerCount(emitter, name)` | Counts current registrations for the name. |

Each emission snapshots its matching registrations and removes the matching one-shot listeners before dispatch. Registration changes apply to subsequent emissions. Every event name on an emitter shares its payload signature. Example expressions are evaluated when the emitter is created. Their values are discarded. Callbacks take that signature, return null, and must have cycle-safe captures. Shared payloads such as objects retain their identity across listeners.

```js
import * as events from "jayess:events";
import { print } from "jayess:console";

function main() {
  const emitter = events.create("", 0);
  events.on(emitter, "reading", (label, value) => {
    print(label);
    print(value);
  });
  events.emit(emitter, "reading", "temperature", 21);
  return 0;
}
```

Run `node custom-test/events/run.js` from the repository root. The probe compares transpile-only output with the Rust used for native compilation, prints `12111` to confirm listener order, and copies the executable into `custom-test/events/dist`.

Run `node custom-test/event-payloads/run.js` for a typed payload probe. It prints `42` and copies the executable into `custom-test/event-payloads/dist`.
