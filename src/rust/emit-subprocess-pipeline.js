import { subprocessStage } from "../semantic/subprocess-stage.js";
import { isUnionType } from "../semantic/value-types.js";
import { emitWorkerTask } from "./emit-async-task.js";
import { emitByteLimit } from "./emit-byte-limit.js";
import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitManagedSubprocess } from "./emit-managed-subprocess.js";
import { readField } from "./emit-object.js";
import { emitPipelineControls } from "./emit-pipeline-controls.js";
import { emitSubprocessArguments } from "./emit-subprocess-arguments.js";
import { matchUnion } from "./emit-union.js";

function pipelineCommands(listType) {
  const command = (stage, type) => {
    const { executable, args, argumentsType } = subprocessStage(type);
    return `{
      let stage = ${stage};
      let fields = stage.borrow();
      let mut command = std::process::Command::new(&*fields.${executable});
      let args = fields.${args}.clone();
      ${emitSubprocessArguments(argumentsType)}
      command
    }`;
  };
  const capture = (stage, type) => isUnionType(type) ? matchUnion(stage, type, "stage", command) : command(stage, type);
  return listType.kind === "array"
    ? `vec![${listType.fields.map(([index, type]) => capture(readField("stages", { index, type }), type)).join(", ")}]`
    : `stages.iter().cloned().map(|stage| ${capture("stage", listType.element)}).collect()`;
}

function runPipeline(operation, background, controls) {
  const complete = (call) => `${call}.unwrap_or_else(|error| {
    ${emitThrow(`format!("${operation}: stage {}: {}", stage, error)`)}
  })`;
  const run = emitManagedSubprocess(undefined, "input", complete, false, controls.token, {
    captureLimit: "limit",
    controller: background ? "&pipeline_control" : undefined,
    timing: controls.timing,
  });
  return `{
    let mut input = Vec::new();
    for (index, mut command) in commands.into_iter().enumerate() {
      ${background ? `if matches!(pipeline_control.try_recv(), Err(std::sync::mpsc::TryRecvError::Disconnected)) {
        ${emitThrow(`"${operation}: pipeline cancelled"`)}
      }` : ""}
      let stage = index + 1;
      ${controls.check}
      let (output, killed, _) = ${run};
      ${controls.check}
      if killed || !output.status.success() {
        let exit = output.status.code().map_or_else(|| "without an exit code".to_owned(),
          |code| format!("with exit code {}", code));
        let stderr = String::from_utf8_lossy(&output.stderr);
        ${emitThrow(`format!("${operation}: stage {} exited {}: {}", stage, exit, stderr)`)}
      }
      input = output.stdout;
    }
    input
  }`;
}

export function emitSubprocessPipeline(operation, [stages, maximum, options], [type, , optionsType]) {
  const background = operation === "subprocess.spawnPipeline";
  const controls = emitPipelineControls(operation, optionsType);
  const run = runPipeline(operation, background, controls);
  const execute = background ? `
    let (stop, pipeline_control) = std::sync::mpsc::sync_channel::<()>(1);
    let worker = crate::JayessWorker::spawn(move || ${run}).unwrap_or_else(|error| {
      ${emitThrow(`format!("${operation}: {}", error)`)}
    });
    ${emitWorkerTask(`{
      let bytes = worker.join().unwrap_or_else(|panic| std::panic::resume_unwind(panic));
      drop(stop);
      ${emitBytesValue("bytes")}
    }`, "worker")}` : emitBytesValue(run);
  return `{
    let stages = ${stages};
    let maximum = ${maximum};
    ${options === undefined ? "" : `let options = ${options};`}
    ${emitByteLimit("maximum", operation)}
    let commands: Vec<std::process::Command> = ${pipelineCommands(type)};
    if commands.is_empty() { ${emitThrow(`"${operation}: expected at least one stage"`)} }
    ${controls.setup}
    ${controls.check}
    ${execute}
  }`;
}
