# Iterator helpers

`jayess:iter` works with Jayess generators and other iterator handles. Its helpers share the handle's position with `for...of` and [`iterator.next`](iterator-next.md).

- `next(iterator)` returns the next value or `null` at completion. Use `iterator.next` when a yielded `null` must be distinguished from completion.
- `toArray(iterator)` collects the remaining values into a read-only sequence.
- `take(iterator, count)` collects up to a nonnegative whole count. Passing zero leaves the iterator at its current position.
- `chain(left, right)` returns a lazy handle that consumes the left iterator and then the right iterator.
- `range(start, end, step)` returns a lazy numeric iterator with an exclusive end. A positive step ascends and a negative step descends. Inputs must be finite and the step must be nonzero. If floating-point rounding prevents the range from advancing, the next read raises a catchable exception.

`map(iterator, callback)` collects callback results, `filter(iterator, callback)` collects elements whose callback result is truthy, and `forEach(iterator, callback)` calls the callback for each element and returns `null`. The collected results are read-only sequences.

`reduce(iterator, callback, initial)` calls the callback with the accumulator and the current element. The callback's result must fit the initial accumulator type. On an empty iterator, `reduce` returns the initial value.

`some` and `find` stop at the first truthy callback result, and `every` stops at the first falsey result. The matching or failing element is consumed, so iteration resumes at the following element. On an empty iterator, `some` returns false, `find` returns `null`, and `every` returns true. Callback exceptions propagate to the caller.
[Typed callback exceptions](callback-throws.md) retain their values.

Run `node custom-test/iter/run.js` or `node custom-test/iter-callbacks/run.js` to build the corresponding probe. Each prints `42` and saves the executable in its `dist/` directory.
