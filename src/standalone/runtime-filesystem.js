import { join } from "jayess:array";
import { exclusiveTextFile } from "../rust/exclusive-text-file.js";

export function runtime_filesystem() {
  return join([exclusiveTextFile(), filesystemSource()], "");
}

function filesystemSource() {
  return `
use std::fs;
use std::io::{self, Write};

fn io_result<T>(result: io::Result<T>, operation: &str) -> T {
    result.unwrap_or_else(|error| fault(&format!("{operation}: {error}")))
}

fn filesystem_worker(
    operation: &'static str,
    run: impl FnOnce() -> io::Result<WorkerValue> + Send + 'static,
) -> V {
    worker_task(move || run().map_err(|error| transfer_error(&format!("{operation}: {error}"))))
}

pub fn stream_copySync(args: Vec<V>) -> V {
    let source = arg(&args, 0);
    let destination = arg(&args, 1);
    let preserve_permissions = match args.get(2) {
        None => false,
        Some(V::Bool(value)) => *value,
        _ => fault("stream.copySync: expected a boolean permission option"),
    };
    io_result(copy_stream_file(text(&source), text(&destination), preserve_permissions), "stream.copySync");
    V::Null
}

`;
}
