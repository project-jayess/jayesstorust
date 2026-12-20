import { join } from "jayess:array";
import { managedChildRuntime } from "../rust/managed-child-runtime.js";
import { captureSubprocessStream } from "../rust/subprocess-capture-runtime.js";
import { startInputWriter } from "../rust/subprocess-input-runtime.js";
import { subprocessBufferType, subprocessControlType, subprocessCursorType } from "../rust/subprocess-stream-types.js";
import { runtimeProcessOptions } from "./runtime-process-options.js";

export function runtimeProcessCore() {
  return join([managedChildRuntime, captureSubprocessStream, runtimeProcessOptions, `
use std::process::{Command, Output, Stdio};

type ProcessBuffer = ${subprocessBufferType};
type ProcessControl = ${subprocessControlType};
type ProcessCursor = ${subprocessCursorType};
type ProcessOutcome = (Output, bool, bool);

struct ProcessReader(ProcessCursor, std::sync::Weak<ProcessControl>);

struct RunningProcess {
    control: Arc<ProcessControl>,
    done: BackgroundResult<std::thread::Result<io::Result<ProcessOutcome>>>,
    stdout: ProcessBuffer,
    stderr: ProcessBuffer,
}

type ProcessHandle = RefCell<Option<RunningProcess>>;

fn child_start(command: &mut Command, input: bool) -> io::Result<RunningChild> {
    command.stdin(if input { Stdio::piped() } else { Stdio::null() })
        .stdout(Stdio::piped()).stderr(Stdio::piped()).spawn().map(RunningChild)
}

fn send_input(child: &mut RunningChild, input: Vec<u8>) -> io::Result<std::thread::JoinHandle<io::Result<()>>> {
    let mut stdin = child.0.stdin.take().expect("piped subprocess stdin");
    ${startInputWriter}
}

fn collect_process_pipe<T>(worker: std::thread::JoinHandle<io::Result<T>>) -> io::Result<T> {
    worker.join().unwrap_or_else(|panic| std::panic::resume_unwind(panic))
}

fn process_snapshot(buffer: ProcessBuffer) -> Vec<u8> {
    match Arc::try_unwrap(buffer) {
        Ok((state, _)) => state.into_inner().unwrap().0,
        Err(buffer) => buffer.0.lock().unwrap().0.clone(),
    }
}

fn control_received(control: &mpsc::Receiver<()>, delay: std::time::Duration) -> bool {
    !matches!(control.recv_timeout(delay), Err(mpsc::RecvTimeoutError::Timeout))
}

fn launch_process(
    mut command: Command, input: Option<Vec<u8>>, controls: ProcessControls,
) -> io::Result<RunningProcess> {
    let mut child = child_start(&mut command, input.is_some())?;
    let started = Instant::now();
    let stdout_buffer = ProcessBuffer::default();
    let stderr_buffer = ProcessBuffer::default();
    let stdout_capture = stdout_buffer.clone();
    let stderr_capture = stderr_buffer.clone();
    let stdout = capture(child.0.stdout.take().expect("piped stdout"), stdout_buffer.clone())?;
    let stderr = capture(child.0.stderr.take().expect("piped stderr"), stderr_buffer.clone())?;
    let writer = input.map(|input| send_input(&mut child, input)).transpose()?;
    let (sender, control) = mpsc::sync_channel(1);
    let done = BackgroundResult::default();
    let ready = done.clone();
    std::thread::Builder::new().spawn(move || {
        let finish = || -> io::Result<ProcessOutcome> {
            let (status, killed, timed_out) = wait_managed_child(&mut child, started, controls.timeout,
                || controls.token.as_ref().is_some_and(|token| token.get().is_some()),
                |delay| control_received(&control, delay))?;
            let read_stdout = collect_process_pipe(stdout);
            let read_stderr = collect_process_pipe(stderr);
            let written = writer.map(collect_process_pipe).transpose();
            read_stdout?;
            read_stderr?;
            written?;
            let stdout = process_snapshot(stdout_capture);
            let stderr = process_snapshot(stderr_capture);
            Ok((Output { status, stdout, stderr }, killed, timed_out))
        };
        ready.finish(std::panic::catch_unwind(std::panic::AssertUnwindSafe(finish)));
    })?;
    Ok(RunningProcess { control: Arc::new(sender), done, stdout: stdout_buffer, stderr: stderr_buffer })
}

async fn process_outcome(process: RunningProcess, operation: &str) -> ProcessOutcome {
    let RunningProcess { control, done, .. } = process;
    let result = done.wait(None, None).await.unwrap_or_else(|panic| std::panic::resume_unwind(panic));
    drop(control);
    io_result(result, operation)
}
`], "");
}
