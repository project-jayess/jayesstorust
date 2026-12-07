# Narrowing after aggregate writes

A direct write to a fixed object field or fixed array slot can narrow subsequent reads of that slot in the same straight-line block. For example, after assigning `record.score = 41` to a field that accepts a number or null, `const total = record.score + 1` can use the current number. The Rust storage type still accepts both values.

The compiler uses the local binding and static slot to track the write. A block or an `if` branch can inherit facts. After an `if`, a fact survives when every branch that reaches the next statement agrees on the slot's type. A branch that returns or throws contributes no facts to that join. Calls, switches, and protected blocks clear the tracked facts.

Any aggregate write invalidates earlier facts because the write could use an alias. A statically resolved destination can then establish a new fact. Rebinding a local clears that binding's facts. Copy a narrowed read into a local before a call if the later computation needs that specific value.

Run `node custom-test/aggregate-write-refinements/run.js` to check fixed object and array reads and alias invalidation. The probe prints `42` and saves its executable under `custom-test/aggregate-write-refinements/dist`.

Run `node custom-test/aggregate-branch-refinements/run.js` to check branch agreement, an early return, and facts carried across a nested block.

## Loop exits

Loop headers, conditions, and bodies can use a fact established before the loop when the loop cannot invalidate it. A call or aggregate write in the condition, body, or update clears those incoming facts conservatively. Rebinding a local clears the facts for that local.

After a loop, a fact survives when every continuing exit agrees on the slot type. With a literal `true` condition, this means each reachable `break`. A `do...while` can also keep facts from paths that reach a call-free test, including paths that use `continue`. A potentially skipped loop or an exit that crosses cleanup can prevent narrowing.

Run `node custom-test/aggregate-loop-refinements/run.js` to verify break exits and post-test iteration with a continue.

Run `node custom-test/aggregate-loop-headers/run.js` to verify that a fixed slot refined before a loop can be used in its condition and body and after the loop.
