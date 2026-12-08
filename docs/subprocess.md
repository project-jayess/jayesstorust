# Synchronous child processes

`jayess:subprocess.runSync(executable, args, options?)` runs a native child process and waits for it to finish. Pass the executable and an array of argument strings separately. The compiler passes them to Rust's process API without building a shell command. [Rust Command API](https://doc.rust-lang.org/std/process/struct.Command.html)

The optional record accepts `cwd` for the child's working directory and `env` for string overrides to its inherited environment. The parent environment is unaffected.

Pass either `stdin` as UTF-8 text or `stdinBytes` as a [byte handle](filesystem-binary.md). The runner writes the input while collecting both output streams and closes stdin when done. If the child closes stdin early, the runner still returns its completion result. With neither option, stdin starts closed. [Rust child process API](https://doc.rust-lang.org/std/process/struct.Child.html#method.wait_with_output)

The result contains UTF-8 `stdout` and `stderr`, plus `exitCode`, which is `null` if the OS provides no numeric code. The output is buffered in memory. A nonzero exit code is returned normally. Launch and decoding errors throw catchable strings.

## Timeouts

Set `timeoutMillis` to a nonnegative whole number. The runner measures the deadline after launch and terminates and reaps the direct child if it is still running when the deadline expires. The result sets `killed` and `timedOut` to true and retains the captured output. Both flags are false for ordinary completion. Output decoding still requires valid UTF-8.

The deadline applies to the direct child. Descendants can keep inherited output pipes open, which can delay the return while the runner collects output.

Run `node custom-test/subprocess-timeout/run.js` to verify both a timed-out child and a child that completes normally with stdin.

## Process handles

Use [subprocess tasks](subprocess-tasks.md) to start background work and collect its completion later using `waitSync`.

`spawn(executable, args, options?)` accepts the same options as `runSync` and returns a handle after launching the child. The runner captures output while Jayess code continues.

`join(handle)` waits and returns the same completion record as `runSync`. It consumes the shared handle, so further calls to `join` or `kill` through any alias throw a catchable string. `kill(handle)` requests termination of the direct child. Use `join` to collect the result. Explicit termination sets `killed` without setting `timedOut`. An already-exited child retains its original result. Dropping the last unjoined handle requests termination, and the background worker reaps the child while the parent process remains running.

Run `node custom-test/subprocess-handles/run.js` to verify joining, termination, and shared handle state.

Pass a `cancellationToken` to `spawn` or `runSync` to use [shared cancellation](subprocess-cancellation.md).

Use [subprocess output streams](subprocess-streams.md) to read stdout or stderr in byte chunks before the child exits.

## Checking completion

`ok(result)` returns true when `exitCode` is zero and `killed` is false. `requireSuccess(result)` applies the same check and returns the original record on success. On failure, it throws the record's `stderr` string, including an empty string if the child produced no diagnostic. Both helpers accept records with the required fields in any order.

[Successful stdout helpers](subprocess-stdout.md) return text, raw bytes, or parsed JSON directly.

[Bounded pipelines](subprocess-pipeline.md) pass raw stdout between ordered subprocess stages.

Run `node custom-test/subprocess-run/run.js` to verify child execution and completion checks. It runs itself as a child and prints `42` after passing the checks.

Run `node custom-test/subprocess-input/run.js` to verify text and binary input, including a child that writes a large response before reading its input.
