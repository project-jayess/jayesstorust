# Generators

The Rust backend has generator declarations and expressions, shared iterator cursors, delegation, control-flow suspension, and typed completion reads. [Yields](../docs/generator-yields.md) · [Iterator stepping and completion](../docs/iterator-next.md)

## Suspend after earlier evaluation

- [Eager right operands and later template interpolations](../docs/generator-saved-operands.md) save earlier values across suspension.
- [Later literal entries and computed property keys](../docs/generator-literal-entries.md) preserve the earlier entries, including spread snapshots.
- [Indexed reads on bindings](../docs/generator-saved-operands.md) retain the receiver while the subscript suspends.
- [Lazy generator expressions](../docs/generator-lazy-operands.md) select short-circuit operands, conditional arms, and optional subscripts before running their yields.
- [Suspending call arguments](../docs/generator-call-arguments.md) preserve the selected callable, earlier evaluated arguments, and fixed spread slots.
- [Suspending assignments](../docs/generator-assignment-targets.md) preserve a member receiver and key across the assigned value's yield, including in counted loop headers. Destructuring assignments can suspend before projecting their right-hand value.
- [Suspending case labels](../docs/generator-yield-case-labels.md) preserve the discriminant and resume case selection in source order.
- [Multiple yields in an expression](../docs/generator-expression-stages.md) preserve evaluation order across eager operands, selected branches, and loop tests.
- [Delegated returns](../docs/generator-delegated-return.md#suspending-the-source-expression) resume their source expression before pulling the delegate and forwarding its completion.
- [Conditional delegated returns](../docs/generator-delegated-return.md#conditional-return-arms) resume their test and forward completion from the chosen arm through cleanup.
- [Suspending destructuring patterns](../docs/generator-patterns.md) retain their source, projected values, and rest exclusions while keys, defaults, or write targets yield.
- [Typed generator catches](../docs/generator-local-exceptions.md) preserve cycle-safe payloads and immutable type refinements through yielding handlers and cleanup.
- Reuse the same resumption rules in the remaining nested expressions, control-flow tests, and protected regions. Preserve the distinct cleanup paths for normal completion, failure, and labeled transfers.

## Resumption and ownership

- Keep initialized bindings and captures that are live across a suspension accessible on the next pull. End ordinary scopes at the usual boundaries and release iterator-owned state once on completion, failure, or drop.
- Keep yielded values, return values, and thrown failures distinct. A yielded `null` can be observed separately from exhaustion through `jayess:iterator.next`.
- The earlier backend could send a value back to a suspended `yield`. Current pulls resume with `null`. Any future send-value API needs an explicit input type and rules for the first pull, resumption through delegation, and completion.
- Extend completion shapes only when the value can remain owned by the iterator without creating a reference cycle. Preserve the identity of supported handles and aggregates.
- [Iterator completion values](../docs/generator-iterator-completion.md) retain cursor identity for numeric ranges, owned Rust iterators, stream chunks, and chains of cycle-safe cursors.
- [Async task completion values](../docs/generator-task-completion.md) retain ready, timed, and native-worker tasks with cycle-safe storage. [Deferred tasks and task callbacks](../docs/generator-deferred-completion.md) use the closure capture analysis to retain eligible live values.

[Generator methods](../docs/class-method-suspension.md) retain the class receiver across pulls. Async generators are a separate extension after both the scheduler and the iterator lifecycle can support suspension and cleanup together.
