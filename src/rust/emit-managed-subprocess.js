import { emitThrow } from "./emit-exceptions.js";
import { startInputWriter } from "./subprocess-input-runtime.js";
import { captureSubprocessStream } from "./subprocess-capture-runtime.js";
import { managedChildRuntime } from "./managed-child-runtime.js";
import { subprocessBufferType } from "./subprocess-stream-types.js";
import { captureBoundedSubprocess } from "./bounded-subprocess-capture.js";
import { emitSubprocessDuration } from "./emit-subprocess-timeout.js";

export function emitManagedSubprocess(timeout, input, complete, spawn, token, { captureLimit, controller, timing } = {}) {
  const bounded = captureLimit !== undefined;
  const capture = bounded ? "capture_bounded" : "capture";
  const duration = timing?.duration ?? emitSubprocessDuration(timeout, false);
  const cancelled = timing?.deadline ? `token.reason_before(${timing.deadline})` : "token.get()";
  const pause = spawn || controller !== undefined ? `match control.recv_timeout(pause) {
    Ok(()) | Err(std::sync::mpsc::RecvTimeoutError::Disconnected) => true,
    Err(std::sync::mpsc::RecvTimeoutError::Timeout) => false,
  }` : "{ std::thread::sleep(pause); false }";
  const captureArgs = (stream) => spawn ? `, ${stream}_capture.clone()`
    : bounded ? `, ${captureLimit}, "${stream}", capture_failed.clone()` : "";
  return `{
    ${managedChildRuntime}
    let timeout: Option<std::time::Duration> = ${duration};
    ${token === undefined ? "" : `let token = ${token};
    if let Some(reason) = ${cancelled} { ${emitThrow("reason")} }`}
    ${complete(`(|| -> std::io::Result<_> {
      ${spawn ? captureSubprocessStream : bounded ? captureBoundedSubprocess : `fn capture<R: std::io::Read + Send + 'static>(mut pipe: R)
        -> std::io::Result<std::thread::JoinHandle<std::io::Result<Vec<u8>>>> {
        std::thread::Builder::new().spawn(move || {
          let mut bytes = Vec::new();
          pipe.read_to_end(&mut bytes)?;
          Ok(bytes)
        })
      }`}
      fn collect<T>(worker: std::thread::JoinHandle<std::io::Result<T>>) -> std::io::Result<T> {
        worker.join().unwrap_or_else(|panic| std::panic::resume_unwind(panic))
      }
      let mut child = RunningChild(command
        .stdin(${input === undefined ? "std::process::Stdio::null()" : "std::process::Stdio::piped()"})
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped()).spawn()?);
      let start = ${timing?.started ?? "std::time::Instant::now()"};
      ${spawn ? `let stdout_buffer = <${subprocessBufferType}>::default();
      let stderr_buffer = <${subprocessBufferType}>::default();
      let stdout_capture = stdout_buffer.clone();
      let stderr_capture = stderr_buffer.clone();` : ""}
      ${bounded ? "let capture_failed = std::sync::Arc::new(std::sync::atomic::AtomicBool::new(false));" : ""}
      let stdout = ${capture}(child.0.stdout.take().expect("piped subprocess stdout")${captureArgs("stdout")})?;
      let stderr = ${capture}(child.0.stderr.take().expect("piped subprocess stderr")${captureArgs("stderr")})?;
      ${input === undefined ? "" : `let input = ${input};
      let mut stdin = child.0.stdin.take().expect("piped subprocess stdin");
      let writer = ${startInputWriter}?;`}
      ${spawn ? "let (sender, control) = std::sync::mpsc::sync_channel::<()>(1);"
        : controller === undefined ? "" : `let control = ${controller};`}
      let finish = move || -> std::io::Result<_> {
        let mut child = child;
        let (status, killed, timed_out) = wait_managed_child(&mut child, start, timeout,
          || false ${token === undefined ? "" : `|| ${cancelled}.is_some()`}
            ${bounded ? "|| capture_failed.load(std::sync::atomic::Ordering::Relaxed)" : ""},
          |pause| ${pause})?;
        ${spawn ? `collect(stdout)?;
        collect(stderr)?;
        let snapshot = |buffer: ${subprocessBufferType}| {
          match std::sync::Arc::try_unwrap(buffer) {
            Ok((state, _)) => state.into_inner().unwrap().0,
            Err(buffer) => buffer.0.lock().unwrap().0.clone(),
          }
        };
        let stdout = snapshot(stdout_capture);
        let stderr = snapshot(stderr_capture);` : `let stdout = collect(stdout);
        let stderr = collect(stderr);
        ${input === undefined ? "" : "let written = collect(writer);"}
        let stdout = stdout?;
        let stderr = stderr?;`}
        ${input === undefined ? "" : spawn ? "collect(writer)?;" : "written?;"}
        Ok((std::process::Output { status, stdout, stderr }, killed, timed_out))
      };
      ${spawn ? `let worker = std::thread::Builder::new().spawn(finish)?;
      Ok(std::rc::Rc::new(std::cell::RefCell::new(Some((std::sync::Arc::new(sender), worker, stdout_buffer, stderr_buffer)))))` : "finish()"}
    })()`)}
  }`;
}
