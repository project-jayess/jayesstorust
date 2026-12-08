import { emitThrow } from "./emit-exceptions.js";
import { quotedString } from "./value-types.js";
import { emitSubprocessInput, emitSubprocessOutput } from "./emit-subprocess-input.js";
import { emitManagedSubprocess } from "./emit-managed-subprocess.js";
import { emitCapturedSubprocess } from "./emit-subprocess-result.js";
import { emitSubprocessHandle } from "./emit-subprocess-handle.js";
import { emitAsyncTask } from "./emit-async-task.js";
import { emitSubprocessArguments } from "./emit-subprocess-arguments.js";

function emitOptions(type) {
  return type?.fields.map(([key, field], index) => {
    if (key === "cwd") return `command.current_dir(&*options.borrow().${index});`;
    if (key !== "env") return "";
    const settings = field.fields.map(([name], position) =>
      `command.env(${quotedString(name)}, &*environment.${position});`).join(" ");
    return `{ let options = options.borrow(); let environment = options.${index}.borrow(); ${settings} }`;
  }).join(" ") ?? "";
}

export function emitSubprocess(operation, [executable, args, options], [, argumentType, optionsType], { mode, projection }) {
  const complete = (call) => `${call}.unwrap_or_else(|error| {
    ${emitThrow(`format!("${operation}: {}", error)`)}
  })`;
  const input = emitSubprocessInput(optionsType);
  const timeout = optionsType?.fields.findIndex(([name]) => name === "timeoutMillis") ?? -1;
  const token = optionsType?.fields.findIndex(([name]) => name === "cancellationToken") ?? -1;
  const spawn = mode !== "sync";
  const execute = !spawn && timeout < 0 && token < 0 ? `(${emitSubprocessOutput(input, complete)}, false, false)`
    : emitManagedSubprocess(timeout < 0 ? undefined : `options.borrow().${timeout}`, input, complete, spawn,
      token < 0 ? undefined : `options.borrow().${token}.clone()`);
  const launched = `{
    let executable = ${executable};
    let args = ${args};
    ${options === undefined ? "" : `let options = ${options};`}
    let mut command = std::process::Command::new(&*executable);
    ${emitSubprocessArguments(argumentType)}
    ${emitOptions(optionsType)}
    ${spawn ? execute : emitCapturedSubprocess(operation, execute, projection)}
  }`;
  return mode === "task"
    ? `{ let child = ${launched}; ${emitAsyncTask(emitSubprocessHandle(operation, "child", projection))} }`
    : launched;
}
