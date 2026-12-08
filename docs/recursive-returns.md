# Recursive return inference

Recursive calls must preserve argument types. A direct self-return can infer its type from another return path, including the other branch of a conditional expression.

If a recursive result is used before the checker has seen a return type, it can infer a provisional type from independently typed returns. Evidence can include scalars, fixed aggregates, resizable arrays, dictionaries, sequences, and native handles. Nested shapes retain their known field and element types. The checker looks through conditional return branches and follows direct calls to find evidence elsewhere in a mutually recursive group.

The inference pass rechecks return expressions using independently typed results as evidence. A conditional inside a record field or array element can supply a base case from its known branch while the recursive branch is unresolved. The compiler then rechecks the recursive branch against the inferred aggregate. A function can also return null at its base case and build a record from optional reads of the previous result. When those reads refer to different fields, inference can use several passes to propagate their types through the returned record.

[Rechecking unresolved calls](recursive-result-replay.md) lets the compiler use return shapes established during type checking, including shapes narrowed by guards and supplied by typed catches. A recursive group still needs independent return evidence. [Scalar alternatives can keep accumulating inside a fixed layout](recursive-scalar-widening.md). The compiler diagnoses shapes that keep growing, such as a record containing the entire previous result.

[Mutable locals](recursive-local-writes.md) can widen when an assignment reads a scalar from a recursive result, including through a destructuring pattern.

For recursive async declarations, inference follows return paths inside the task body and uses the result type of an awaited recursive call. An async function can use a nullable base case and construct a record from the previous result, or await another function in a mutually recursive group with a stable result.

[Recursive typed throws](recursive-throws.md) are inferred alongside
successful results. Awaiting a recursive call can expose its inferred
rejection type to a catch.

An operand of `&&` or `||` with a known type can seed inference when the other operand depends on a recursive call. For example, `return label || chooseLabel("ready");` in a recursive `chooseLabel(label)` uses the parameter's type as evidence. The final check still requires both operands to have matching types.

A known nullable left operand of `??` can also seed inference when the
fallback depends on a recursive result. For example, in
`{ score: base(depth) ?? readScore(build(depth - 1)) }`, the present value
from `base` gives the record field its provisional type. The compiler then
rechecks the fallback against the inferred shape.

Run `node custom-test/recursive-coalesce-return/run.js` to verify the record
in both compiler modes. The native executable prints `42`.

A [known fallback](recursive-coalesce-fallback.md) can also provide evidence
while the left operand of `??` depends on an unresolved recursive call.

A named callable with an inferable parameter and result signature can supply return evidence, including when it appears inside a fixed record or array. Its result signature may itself contain an aggregate.

A [call through a typed callable binding](recursive-callable-evidence.md) can
also provide evidence while an argument depends on the recursive result.
[Local callables](recursive-local-callables.md) can supply fixed aggregate
results, and a typed call can contribute evidence from a partially known
fixed argument.
A [direct call to a Jayess helper](recursive-helper-evidence.md) can supply
evidence from its body while some argument types are still unresolved.
The helper can also read [known fields inside a partially inferred aggregate](recursive-aggregate-evidence.md).
[Null guards in a helper](recursive-guard-evidence.md) can supply evidence
from a nullable recursive result.

[Compatible partial return paths](recursive-complementary-evidence.md)
can supply complementary field types for the same fixed layout.
[Nullable recursive returns](recursive-nullable-evidence.md) retain `null`
and independently typed alternatives while combining compatible fields by layout.
[Conditional values inside a return](recursive-conditional-evidence.md)
can preserve complementary field types from their two branches.
[Namespace value exports](recursive-namespace-evidence.md) also supply
evidence from their known types.
[Imported callable values](recursive-imported-callables.md) supply result
evidence through named and namespace calls.

Run `node custom-test/recursive-return/run.js` to compare compiler modes and build the native probe. The executable prints `42`.

Run `node custom-test/recursive-aggregate/run.js` for the fixed-object and fixed-array probe.

Run `node custom-test/recursive-derived-shape/run.js` to verify a nullable record built from a recursive result and a recursive function returning mixed scalars.

Run `node custom-test/recursive-field-inference/run.js` to verify a recursive record whose field types stabilize over several passes. The probe verifies both compiler modes and saves an executable that prints `42`.

Run `node custom-test/recursive-conditional-fields/run.js` to verify conditional base cases inside recursive records and fixed arrays. The native executable prints `42`.

Run `node custom-test/recursive-async-return/run.js` to verify self-recursive and mutually recursive async results in both compiler modes. The executable prints `42` and is saved under the probe's `dist/` directory.

Run `node custom-test/recursive-logical-return/run.js` to verify string and boolean results inferred from short-circuit expressions. The native executable prints `42`.

Run `node custom-test/recursive-callable-return/run.js` to verify a recursive record containing a named callable. The probe compares both compiler modes and runs the callable returned by the native program.

Run `node custom-test/recursive-container-shape/run.js` to verify writes to a recursively returned resizable array and a recursive record containing a sequence and byte handle.
