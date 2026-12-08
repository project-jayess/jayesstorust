import { emitThrow } from "./emit-exceptions.js";
import { emitSubprocessDuration } from "./emit-subprocess-timeout.js";

export function emitPipelineControls(operation, optionsType) {
  const timeout = optionsType?.fields.findIndex(([name]) => name === "timeoutMillis") ?? -1;
  const token = optionsType?.fields.findIndex(([name]) => name === "cancellationToken") ?? -1;
  const timed = timeout >= 0;
  const cancellable = token >= 0;
  const deadline = timed && cancellable ? "pipeline_deadline" : undefined;
  return {
    setup: `
      ${cancellable ? `let pipeline_token = options.borrow().${token}.clone();` : ""}
      ${timed ? `let pipeline_timeout = ${emitSubprocessDuration(`options.borrow().${timeout}`)};
      let pipeline_started = std::time::Instant::now();` : ""}
      ${deadline ? "let pipeline_deadline = pipeline_timeout.and_then(|time| pipeline_started.checked_add(time));" : ""}`,
    check: `
      ${timed ? "let expired = pipeline_timeout.is_some_and(|time| pipeline_started.elapsed() >= time);" : ""}
      ${cancellable ? `if let Some(reason) = pipeline_token.final_reason(${deadline ?? "None"}) {
        ${emitThrow("reason")}
      }` : ""}
      ${timed ? `if expired { ${emitThrow(`"${operation}: pipeline timed out"`)} }` : ""}`,
    timing: timed ? { duration: "pipeline_timeout", started: "pipeline_started", deadline } : undefined,
    token: cancellable ? "pipeline_token.clone()" : undefined,
  };
}
