import { emitThrow } from "./emit-exceptions.js";
import { catchFutureRuntime } from "./catch-future-runtime.js";

export const usesLocalTaskRuntime = (source) =>
  source.includes("crate::jayess_local_task(") || source.includes("crate::jayess_await_local(");

export const localTaskRuntime = `
pub(crate) fn jayess_local_task<T: 'static>(
    body: impl std::future::Future<Output = T> + 'static,
) -> std::rc::Rc<std::cell::RefCell<JayessTask<T>>> {
    let work = JayessTaskWork::Local(Box::pin(body), jayess_run_local);
    std::rc::Rc::new(std::cell::RefCell::new(JayessTask { work: Some(work), readiness: None }))
}

pub(crate) async fn jayess_await_local<T: 'static>(
    task: std::rc::Rc<std::cell::RefCell<JayessTask<T>>>,
    operation: &'static str,
) -> T {
    let (work, readiness) = {
        let mut task = task.borrow_mut();
        (task.work.take(), task.readiness.take())
    };
    drop(task);
    match work {
        Some(JayessTaskWork::Local(future, _)) => future.await,
        Some(JayessTaskWork::Blocking(body)) => {
            if let Some(readiness) = readiness {
                jayess_wait_local(&readiness).await;
            }
            body()
        }
        None => { ${emitThrow('format!("{operation}: task already consumed")')} }
    }
}

${catchFutureRuntime}
`;
