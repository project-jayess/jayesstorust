import { join } from "jayess:array";
import { captureBoundedSubprocess } from "../rust/bounded-subprocess-capture.js";

export function runtimeProcessPipeline() {
  return join([captureBoundedSubprocess, `
struct ProcessPipeline {
    commands: Vec<Command>,
    limit: usize,
    controls: ProcessControls,
    started: Instant,
}

impl ProcessPipeline {
    fn check(&self, operation: &str, deadline: Option<Instant>, stop: Option<&mpsc::Receiver<()>>) -> Result<(), String> {
        if let Some(reason) = self.controls.token.as_ref().and_then(|token| token.final_reason(deadline)) {
            return Err(reason.to_owned());
        }
        if self.controls.timeout.is_some_and(|timeout| self.started.elapsed() >= timeout) {
            return Err(format!("{operation}: pipeline timed out"));
        }
        if stop.is_some_and(|control| !matches!(control.try_recv(), Err(mpsc::TryRecvError::Empty))) {
            return Err(format!("{operation}: pipeline cancelled"));
        }
        Ok(())
    }

    fn run(mut self, operation: &str, stop: Option<&mpsc::Receiver<()>>) -> Result<Vec<u8>, String> {
        let deadline = self.controls.timeout.and_then(|timeout| self.started.checked_add(timeout));
        let mut bytes = Vec::new();
        for (index, mut command) in std::mem::take(&mut self.commands).into_iter().enumerate() {
            self.check(operation, deadline, stop)?;
            let stage = index + 1;
            let (output, killed, _) = self.stage(&mut command, bytes, deadline, stop)
                .map_err(|error| format!("{operation}: stage {stage}: {error}"))?;
            self.check(operation, deadline, stop)?;
            if killed || !output.status.success() {
                let exit = output.status.code().map_or_else(|| "without an exit code".to_owned(),
                    |code| format!("with exit code {code}"));
                return Err(format!("{operation}: stage {stage} exited {exit}: {}", String::from_utf8_lossy(&output.stderr)));
            }
            bytes = output.stdout;
        }
        Ok(bytes)
    }

    fn stage(
        &self, command: &mut Command, input: Vec<u8>, deadline: Option<Instant>, stop: Option<&mpsc::Receiver<()>>,
    ) -> io::Result<ProcessOutcome> {
        use std::sync::atomic::{AtomicBool, Ordering};
        let mut child = child_start(command, true)?;
        let failed = Arc::new(AtomicBool::new(false));
        let stdout = capture_bounded(child.0.stdout.take().unwrap(), self.limit, "stdout", failed.clone())?;
        let stderr = capture_bounded(child.0.stderr.take().unwrap(), self.limit, "stderr", failed.clone())?;
        let input = send_input(&mut child, input)?;
        let (status, killed, timed_out) = wait_managed_child(&mut child, self.started, self.controls.timeout,
            || failed.load(Ordering::Relaxed) || self.controls.token.as_ref().is_some_and(|token| token.reason_before(deadline).is_some()),
            |delay| match stop {
                Some(control) => control_received(control, delay),
                None => { std::thread::sleep(delay); false }
            })?;
        let stdout = collect_process_pipe(stdout);
        let stderr = collect_process_pipe(stderr);
        let input = collect_process_pipe(input);
        let output = Output { status, stdout: stdout?, stderr: stderr? };
        input?;
        Ok((output, killed, timed_out))
    }
}

fn subprocess_pipeline(args: &[V], operation: &str) -> ProcessPipeline {
    let limit = checked_byte_limit(number(&args[1]))
        .unwrap_or_else(|| fault(&format!("{operation}: expected a nonnegative whole byte limit in range")));
    let commands = with_items(&args[0], |stages| {
        if stages.is_empty() { fault(&format!("{operation}: expected at least one stage")); }
        stages.iter().map(|stage| {
            let V::Record(fields) = stage else { fault("Pipeline stages require fixed objects"); };
            let fields = fields.borrow();
            let executable = fields.get("executable").unwrap_or_else(|| fault("Pipeline stage requires an executable"));
            let arguments = fields.get("args").unwrap_or_else(|| fault("Pipeline stage requires args"));
            let mut command = Command::new(text(executable));
            command.args(process_arguments(arguments));
            command
        }).collect()
    });
    let controls = args.get(2).map_or_else(ProcessControls::default, |options| {
        let V::Record(fields) = options else { fault("Pipeline options require a fixed object"); };
        let fields = fields.borrow();
        for key in fields.keys() {
            if !matches!(key.as_str(), "timeoutMillis" | "cancellationToken") {
                fault(&format!("Invalid pipeline option '{key}'"));
            }
        }
        process_controls(&fields, operation)
    });
    let pipeline = ProcessPipeline { commands, limit, controls, started: Instant::now() };
    let deadline = pipeline.controls.timeout.and_then(|timeout| pipeline.started.checked_add(timeout));
    pipeline.check(operation, deadline, None).unwrap_or_else(|message| fault(&message));
    pipeline
}

pub fn subprocess_runPipelineSync(args: Vec<V>) -> V {
    let operation = "subprocess.runPipelineSync";
    let bytes = subprocess_pipeline(&args, operation).run(operation, None).unwrap_or_else(|message| fault(&message));
    V::bytes(bytes)
}

pub fn subprocess_spawnPipeline(args: Vec<V>) -> V {
    let operation = "subprocess.spawnPipeline";
    let pipeline = subprocess_pipeline(&args, operation);
    let (stop, control) = mpsc::sync_channel(1);
    let done = BackgroundResult::default();
    let ready = done.clone();
    io_result(std::thread::Builder::new().spawn(move || {
        ready.finish(std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| pipeline.run(operation, Some(&control)))));
    }), operation);
    V::task(vec![], async move {
        let bytes = done.wait(None, None).await.unwrap_or_else(|panic| std::panic::resume_unwind(panic));
        drop(stop);
        V::bytes(bytes.unwrap_or_else(|message| fault(&message)))
    })
}
`], "");
}
