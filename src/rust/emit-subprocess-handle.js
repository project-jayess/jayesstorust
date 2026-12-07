import { emitThrow } from "./emit-exceptions.js";
import { emitCapturedSubprocess } from "./emit-subprocess-result.js";

export function emitSubprocessHandle(operation, code, projection) {
  const consumed = emitThrow(`"${operation}: subprocess already joined"`);
  if (operation === "subprocess.kill") {
    return `{
      let handle = ${code};
      let state = handle.borrow();
      let Some((sender, ..)) = state.as_ref() else { ${consumed} };
      let _ = sender.try_send(());
    }`;
  }
  if (operation === "subprocess.stdout" || operation === "subprocess.stderr") {
    const buffer = operation === "subprocess.stdout" ? 2 : 3;
    return `{
      let handle = ${code};
      let state = handle.borrow();
      let Some(process) = state.as_ref() else { ${consumed} };
      let cursor = std::sync::Arc::new(std::sync::Mutex::new((process.${buffer}.clone(), 0_usize)));
      std::rc::Rc::new((cursor, std::sync::Arc::downgrade(&process.0)))
    }`;
  }
  const wait = `worker.join().unwrap_or_else(|panic| std::panic::resume_unwind(panic)).unwrap_or_else(|error| {
    ${emitThrow(`format!("${operation}: {}", error)`)}
  })`;
  return `{
    let handle = ${code};
    let Some((sender, worker, ..)) = handle.borrow_mut().take() else { ${consumed} };
    let completion = ${wait};
    drop(sender);
    ${emitCapturedSubprocess(operation, "completion", projection)}
  }`;
}
