import { asyncTaskControls } from "../stdlib/async-task-control.js";
import { emitLocalTask } from "./emit-async-task.js";
import { emitTimerDeadline } from "./emit-timer-deadline.js";

export function emitAsyncTaskControl(operation, [input, ...controls]) {
  const layout = asyncTaskControls.get(operation);
  const names = layout.map((type) => type === "number" ? "duration_value" : "token");
  const setup = names.map((name, index) => `let ${name} = ${controls[index]};`);
  const timed = names.includes("duration_value");
  if (timed) setup.push(emitTimerDeadline(operation, "duration_value"));
  const deadline = timed ? "Some(deadline)" : "None";
  const token = names.includes("token") ? "Some(token)" : "None";
  const wait = `crate::jayess_control_task(task_input, ${deadline}, ${token}, "${operation}").await`;
  return `{ let task_input = ${input}; ${setup.join(" ")} ${emitLocalTask(wait)} }`;
}
