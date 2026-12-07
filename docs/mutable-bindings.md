# Mutable local bindings

A local `var` can store several scalar types when the compiler can infer the possible assignment types. Inference follows local aliases with known scalar types, as well as scalar literals, arithmetic, comparisons, unary operators, and conditionals whose branches each have a known scalar type. The compiler uses one Rust union type for the binding, including writes in nested blocks and closures.

```js
var status = null;
const begin = () => { status = "working"; };
begin();
if (status === "working") { status = 42; }
console.print(status);
```

A shadowing declaration has its own inferred type. A captured mutable binding shares its storage with the surrounding scope. The inferred union applies throughout the binding's scope. An operation that requires a single scalar type still needs an operand with that type.

Inference also uses declared scalar results of directly imported standard-library functions and Rust functions, including namespace calls. For example, assigning `number.parseInt("42")` can add number and null to an existing string binding. The call still runs at runtime.

The compiler also infers scalar call results from functions with known argument shapes and analyzable return paths. It follows scalar defaults, declarations and assignments, nested scopes, conditionals, loops, switches, protected blocks, and calls to other eligible functions, including imports. A catch binding contributes a string type. If a `finally` block always completes abruptly, only its returns contribute to the result. Inferred return types use the callee's widened storage types and can widen captured locals in the caller.

Run `node custom-test/inferred-call-widening/run.js` to verify a captured local that holds a number, string, and null. The earlier probes are `node custom-test/mutable-widening/run.js` and `node custom-test/call-result-widening/run.js`.

Run `node custom-test/protected-call-widening/run.js` to verify caught messages, conditional cleanup returns, and an unconditional override of a pending object return.

When a callee returns an iteration binding, the compiler uses the same iteration type rules as ordinary analysis. Known array shapes supply element types, string iteration supplies characters, and key iteration supplies strings. A path that bypasses the loop still contributes its own return type. Run `node custom-test/iteration-call-widening/run.js` to verify those cases.

Known array and object shapes also support inference through destructured parameters and local bindings. This pass uses the same field, computed-key, default, and rest projection rules as ordinary destructuring. Run `node custom-test/destructured-call-widening/run.js` to verify the caller's widened result.

Property access, computed array indices and object keys, and optional member reads also use the ordinary projection rules. Missing computed entries contribute `null`, and a nullish fallback can narrow the resulting type. Run `node custom-test/member-call-widening/run.js` to verify these reads in callees.

Typed built-ins can supply shapes too. The widening pass reuses their result-type rules for known inputs, so it can follow resizable array snapshots, array reads, and mutable object lookups. Run `node custom-test/dynamic-call-widening/run.js` to verify widening from these operations.

The pass also follows scalar return types of named function values and closures with inferable signatures and captures. This includes callbacks passed into other Jayess functions, callable object fields, and optional calls. Run `node custom-test/first-class-call-widening/run.js` to verify these cases.

## Branch narrowing

An `if` comparison against `null` can narrow reads of a nullable local to the present value or to `null` in the corresponding branch. Equality, inequality, and their negations work. The stored type stays nullable.

With `&&` or `||`, the right operand can use facts established by the left operand on the path that evaluates it. For example, `value !== null && value > 0` can compare `value` as a number. After a compound condition, a branch keeps only the facts guaranteed by every short-circuit path that reaches it.

Direct assignments to nullable locals establish whether the assigned value is null or present. Assigning a nullable value clears the fact, and a fresh guard can establish it again. After an `if`, the compiler keeps facts shared by every branch that can reach the next statement. A branch that exits early leaves the surviving branch's facts available.

Compound statements that may write a binding can clear its facts. Mutable locals that closures can write are excluded from narrowing, and refinements stay within the current function.

Run `node custom-test/null-refinements/run.js` to verify nullable numbers and objects in native code.

See [aggregate write refinements](aggregate-write-refinements.md) to narrow reads of fixed slots after a definite write.

`bytes.isBytes(value)` narrows a mixed local binding to bytes on the true path and removes bytes from its type on the false path. This works with named imports, renamed imports, and namespace imports. The same write invalidation rules apply. Run `node custom-test/type-predicate-narrowing/run.js` to verify both branches.

`array.isArray(value)` recognizes fixed and resizable arrays. Its true path retains the array types from the original binding, and its false path retains the other types. Sequence snapshots return false. Run `node custom-test/array-type-guards/run.js` to verify these guards with arrays, records, strings, and null.

`isFinite(value)` and `isInteger(value)` from `jayess:number` narrow a local binding to a number on the true path. A false result can still be a number, such as infinity for `isFinite` or a fraction for `isInteger`. Run `node custom-test/numeric-type-guards/run.js` to verify the guards and subsequent arithmetic.

## Loop guards

The body of a `while` or classic `for` loop can use the null facts established by a true condition. After a loop, a fact survives when the condition exit and all reachable breaks agree. A break through a protected region contributes no facts from before cleanup. Loop headers conservatively drop facts for locals the loop can write before checking a fresh condition.

Run `node custom-test/loop-null-refinements/run.js` to verify narrowing in loop bodies and after both condition-based and explicit exits.
