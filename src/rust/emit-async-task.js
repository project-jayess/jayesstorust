import { emitThrow } from "./emit-exceptions.js";

export function emitAsyncTask(body, readiness) {
  const task = readiness ? "with_readiness(task, readiness)" : "deferred(task)";
  return `{
    ${readiness ? `let readiness = ${readiness};` : ""}
    let task: Box<dyn FnOnce() -> _> = Box::new(move || ${body});
    std::rc::Rc::new(std::cell::RefCell::new(crate::JayessTask::${task}))
  }`;
}

export function emitWorkerTask(body, worker) {
  return emitAsyncTask(body, `crate::JayessTaskReadiness::Worker(${worker}.readiness.clone())`);
}

export function emitDeferredTask(args, emitBody, readiness) {
  const names = args.map((_, index) => `task_arg_${index}`);
  const setup = args.map((value, index) => `let ${names[index]} = ${value};`);
  return `{ ${setup.join(" ")} ${emitAsyncTask(emitBody(names), readiness)} }`;
}

export function emitAsyncWait(task, operation = "async.waitSync") {
  return `{
    let task = ${task};
    let Some(wait) = task.borrow_mut().take() else {
      ${emitThrow(`"${operation}: task already consumed"`)}
    };
    wait()
  }`;
}
