# Ownership checks in the standalone compiler

Rust values retain their captures, bound receivers, and aggregate elements.
The runtime checks ownership before a write into storage and before a
generator retains its final value. An ownership cycle raises a catchable
Jayess exception. A rejected write leaves the destination intact.

The ownership check visits live allocations with a worklist. It releases
each container borrow before inspecting the referenced allocation. The
same walk follows fixed and resizable arrays, records, dictionaries,
class fields, captured bindings, pending tasks, and generator cursors.
Deep chains use heap-backed traversal state.

Suspended generators track possible retained references with weak handles.
These handles allow cycle checks without extending the referenced value's
lifetime. The generator clears the observations when it completes and
retains only its completion value. Some live aliases observed during a pull
can still conservatively participate in the check. [Generator storage](standalone-generators.md)

A synchronous call during a pull has its own observation scope. Aliases
observed only inside that call leave the cursor's owner set when the call
returns. Returned values and thrown payloads transfer their observations
to the caller, including when a `finally` block suspends. References held
through earlier captures and containers keep their ownership edges.

A producer scopes initializers, assignments, discarded expressions,
conditions, and yield operands across suspension. Each evaluation holds
weak ownership edges for its own intermediate values. Completion or
cancellation releases those edges. Overlapping evaluations can hold
independent edges to the same allocation.

Local bindings and destructured values keep their own edges until scope exit. Mutable
bindings replace the edge when assigned and retain the shared slot once
captured. Closures that escape the scope retain their captures through
their own storage. Return values and typed exceptions can carry their edges
across an awaited cleanup.

Run `node custom-test/standalone-owner-graph/run.js` to build the probe.
It attempts a cycle through a chain of 6,000 records, a class receiver,
a bound method, and a task. It verifies the rejected write, evaluates the
retained method, and prints `42`.

Run `node custom-test/standalone-call-lifetime/run.js` to verify temporary
reads in nested calls and direct expressions, and retained values that
return or throw across suspension.

Run `node custom-test/standalone-suspension-ownership/run.js` to exercise
overlapping waits, cancelled pulls, and locals that expire while a cursor
remains reachable. It also holds assignment targets and destructuring
inputs through suspension. The executable prints `42`.
