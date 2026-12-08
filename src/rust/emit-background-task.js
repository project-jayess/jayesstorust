import { emitWorkerTask } from "./emit-async-task.js";
import { emitThrow } from "./emit-exceptions.js";
import { threadValue } from "./emit-thread-values.js";
import { emitWorkerOutcome, emitJoinedWorkerOutcome } from "./emit-worker-rejection.js";

export function emitBackgroundTask(args, types, result, emitBody, rejection) {
  const names = args.map((_, index) => `task_arg_${index}`);
  const transfer = args.map((value, index) =>
    `let ${names[index]} = ${threadValue(value, types[index], true)};`).join(" ");
  const body = emitBody(names.map((name, index) => threadValue(name, types[index], false)));
  const outcome = rejection === undefined ? threadValue(body, result, true) : emitWorkerOutcome(body, result, rejection);
  const joined = rejection === undefined ? threadValue("value", result, false) : emitJoinedWorkerOutcome(result, rejection);
  const wait = `match worker.join() {
    Ok(value) => ${joined},
    Err(error) => std::panic::resume_unwind(error),
  }`;
  return `{ ${transfer}
    let worker = crate::JayessWorker::spawn(move || ${outcome})
      .unwrap_or_else(|error| { ${emitThrow('format!("Could not start background task: {}", error)')} });
    ${emitWorkerTask(wait, "worker")}
  }`;
}
