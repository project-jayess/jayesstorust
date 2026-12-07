import { emitThrow } from "./emit-exceptions.js";

export function emitAsyncTask(body) {
  return `{
    let task: Box<dyn FnOnce() -> _> = Box::new(move || ${body});
    std::rc::Rc::new(std::cell::RefCell::new(Some(task)))
  }`;
}

export function emitDeferredTask(args, emitBody) {
  const names = args.map((_, index) => `task_arg_${index}`);
  const setup = args.map((value, index) => `let ${names[index]} = ${value};`);
  return `{ ${setup.join(" ")} ${emitAsyncTask(emitBody(names))} }`;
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
