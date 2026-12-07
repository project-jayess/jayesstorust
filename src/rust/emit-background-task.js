import { emitAsyncTask } from "./emit-async-task.js";
import { emitThrow } from "./emit-exceptions.js";
import { threadValue } from "./emit-thread-values.js";

export function emitBackgroundTask(args, types, result, emitBody) {
  const names = args.map((_, index) => `task_arg_${index}`);
  const transfer = args.map((value, index) =>
    `let ${names[index]} = ${threadValue(value, types[index], true)};`).join(" ");
  const body = emitBody(names.map((name, index) => threadValue(name, types[index], false)));
  const wait = `match worker.join() {
    Ok(value) => ${threadValue("value", result, false)},
    Err(error) => std::panic::resume_unwind(error),
  }`;
  return `{ ${transfer}
    let worker = std::thread::Builder::new().spawn(move || ${threadValue(body, result, true)})
      .unwrap_or_else(|error| { ${emitThrow('format!("Could not start background task: {}", error)')} });
    ${emitAsyncTask(wait)}
  }`;
}
