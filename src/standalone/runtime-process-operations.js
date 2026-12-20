export const runtimeProcessOperations = `
#[derive(Clone, Copy)]
enum ProcessProjection { Completion, Text, Bytes, Json }

fn process_text(bytes: Vec<u8>, stream: &str, operation: &str) -> V {
    V::text(String::from_utf8(bytes).unwrap_or_else(|error| fault(&format!("{operation} {stream}: {error}"))))
}

fn process_result((output, killed, timed_out): ProcessOutcome, operation: &str, projection: ProcessProjection) -> V {
    if matches!(projection, ProcessProjection::Completion) {
        return V::record(vec![
            ("stdout", process_text(output.stdout, "stdout", operation)),
            ("stderr", process_text(output.stderr, "stderr", operation)),
            ("exitCode", output.status.code().map_or(V::Null, |code| V::Number(code.into()))),
            ("killed", V::Bool(killed)),
            ("timedOut", V::Bool(timed_out)),
        ]);
    }
    if killed || !output.status.success() { fault(&String::from_utf8_lossy(&output.stderr)); }
    match projection {
        ProcessProjection::Text => process_text(output.stdout, "stdout", operation),
        ProcessProjection::Bytes => V::bytes(output.stdout),
        ProcessProjection::Json => json_parse(vec![process_text(output.stdout, "stdout", operation)]),
        ProcessProjection::Completion => unreachable!(),
    }
}

fn start_command(args: &[V], operation: &str) -> RunningProcess {
    let mut command = process_command(args);
    let (input, controls) = process_options(&mut command, args.get(2), operation);
    if let Some(reason) = controls.token.as_ref().and_then(|token| token.get()) { fault(reason); }
    io_result(launch_process(command, input, controls), operation)
}

fn process_run(args: Vec<V>, operation: &'static str, projection: ProcessProjection, deferred: bool) -> V {
    let process = start_command(&args, operation);
    let collect = async move { process_result(process_outcome(process, operation).await, operation, projection) };
    if deferred { V::task(vec![], collect) } else { drive_task(collect) }
}

fn process_handle(value: &V) -> Rc<ProcessHandle> { native_payload(value, "processHandle") }

pub fn subprocess_spawn(args: Vec<V>) -> V {
    V::native_value("processHandle", RefCell::new(Some(start_command(&args, "subprocess.spawn"))))
}

pub fn subprocess_isProcessHandle(args: Vec<V>) -> V { V::Bool(value_kind(&args[0]) == "processHandle") }

pub fn subprocess_join(args: Vec<V>) -> V {
    let process = process_handle(&args[0]).borrow_mut().take()
        .unwrap_or_else(|| fault("subprocess.join: subprocess already joined"));
    let result = drive_task(process_outcome(process, "subprocess.join"));
    process_result(result, "subprocess.join", ProcessProjection::Completion)
}

pub fn subprocess_kill(args: Vec<V>) -> V {
    let handle = process_handle(&args[0]);
    let state = handle.borrow();
    let process = state.as_ref().unwrap_or_else(|| fault("subprocess.kill: subprocess already joined"));
    let _ = process.control.try_send(());
    V::Null
}

fn process_reader(value: &V, operation: &str, buffer: impl FnOnce(&RunningProcess) -> &ProcessBuffer) -> V {
    let handle = process_handle(value);
    let state = handle.borrow();
    let process = state.as_ref().unwrap_or_else(|| fault(&format!("{operation}: subprocess already joined")));
    let cursor = Arc::new(std::sync::Mutex::new((buffer(process).clone(), 0)));
    V::native_value("subprocessStream", ProcessReader(cursor, Arc::downgrade(&process.control)))
}

pub fn subprocess_stdout(args: Vec<V>) -> V { process_reader(&args[0], "subprocess.stdout", |state| &state.stdout) }
pub fn subprocess_stderr(args: Vec<V>) -> V { process_reader(&args[0], "subprocess.stderr", |state| &state.stderr) }

fn completion_ok(fields: &BTreeMap<String, V>) -> bool {
    let killed = fields.get("killed");
    let code = fields.get("exitCode");
    match (killed, code) {
        (Some(V::Bool(killed)), Some(V::Number(code))) => !killed && *code == 0.0,
        (Some(V::Bool(_)), Some(V::Null)) => false,
        _ => fault("Subprocess result requires a numeric or null exitCode and a boolean killed field"),
    }
}

pub fn subprocess_ok(args: Vec<V>) -> V {
    with_object_fields(&args[0], |fields| V::Bool(completion_ok(fields)))
}

pub fn subprocess_requireSuccess(args: Vec<V>) -> V {
    with_object_fields(&args[0], |fields| {
        let error = text(fields.get("stderr").unwrap_or_else(|| fault("Subprocess result requires a string stderr field")));
        if !completion_ok(fields) { fault(error); }
    });
    args[0].clone()
}

macro_rules! subprocess_commands {
    ($($sync:ident, $task:ident, $projection:ident, $operation:literal),+ $(,)?) => {
        $(pub fn $sync(args: Vec<V>) -> V {
            process_run(args, concat!($operation, "Sync"), ProcessProjection::$projection, false)
        }
        pub fn $task(args: Vec<V>) -> V {
            process_run(args, $operation, ProcessProjection::$projection, true)
        })+
    };
}
subprocess_commands! {
    subprocess_runSync, subprocess_run, Completion, "subprocess.run",
    subprocess_runTextSync, subprocess_runText, Text, "subprocess.runText",
    subprocess_runBytesSync, subprocess_runBytes, Bytes, "subprocess.runBytes",
    subprocess_runJsonSync, subprocess_runJson, Json, "subprocess.runJson",
}
`;
