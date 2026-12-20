# Standalone streams, subprocesses, and timers

The compiler source package emits native Rust for `jayess:stream`,
`jayess:subprocess`, and `jayess:timers`. `transpileFile()` writes the Cargo
project. `compileFile()` builds the same project and returns its executable.

## Streams and subprocesses

File stream aliases share the cursor and close state. Use `readChunk` for
incremental bytes, `collectBytes` or `collectText` for a bounded complete read,
and `readText` for a byte-limited prefix. `tee` and `pipeAll` transfer data
in order, and `pipeWithCancellation` checks a cancellation token while
transferring. `streamSha1` and `streamSha256` read chunks with Ring and advance
the reader's cursor. [Stream tasks](async-streams.md) · [Stream collection](stream-collection.md) · [Hashing](hash.md)

Subprocesses take an executable and separate argument values. The Rust runtime
starts them directly, captures stdout and stderr independently, and reaps
the direct child on cancellation, timeout, or abandonment. `spawn` exposes
live output readers, and `join` waits for the final status. Pipelines cap
each stage's output and share one deadline across the stages.
[Subprocess APIs](subprocess.md) · [Pipeline controls](subprocess-pipeline-controls.md)

## Timers

`setTimeout` and `setInterval` queue callbacks on the consuming thread.
They snapshot the argument slots while retaining the identity of each value.
Use `runNext()` to drive one callback explicitly or await a timer's `done`
task. Sleep and native worker waits also service due callbacks. A cancelled
interval's `done` task retains its most recent result.
[Timer callbacks](timer-callbacks.md) · [Local timer waits](timer-local-wait.md)

## Run the probes

Build the standalone compiler from the npm tarball and run selected probes.

```powershell
node custom-test/standalone-compiler/run-host.js --packed stream-pipe-batch subprocess-pipeline-controls timer-local-wait
```

The runner compares the emitted Rust and Cargo manifests, then installs the
verified executables in each probe's `dist/` directory. Scratch projects go
under `temp/`. Remove the probe names to run the full host matrix. Each probe
prints `42` and exits with status `42` after passing.

```powershell
.\custom-test\stream-pipe-batch\dist\stream_pipe_batch_standalone.exe
.\custom-test\subprocess-pipeline\dist\subprocess_pipeline_controls_standalone.exe
.\custom-test\timer-local-wait\dist\timer_local_wait_standalone.exe
```
