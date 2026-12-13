export function runtime_task_composition() {
  return `
fn task_outcome(result: std::thread::Result<V>) -> Result<V, V> {
    match result {
        Ok(value) => Ok(value),
        Err(payload) => Err(caught(payload).unwrap_or_else(|panic| std::panic::resume_unwind(panic))),
    }
}

fn require_callback(value: &V, count: usize, operation: &str) {
    if !matches!(value, V::Callable(callback) if callback.accepts(count)) {
        fault(&format!("{operation}: expected a callable accepting {count} arguments"));
    }
}

async fn callback_result(callback: V, args: Vec<V>, operation: &str) -> V {
    let result = invoke(callback, args);
    if matches!(&result, V::Task(_)) { await_task(result, operation).await } else { result }
}

pub fn async_catchError(args: Vec<V>) -> V {
    task_handle(&args[0], "catchError");
    require_callback(&args[1], 1, "catchError");
    captured_task(args, |args| async move {
        let result = jayess_catch_future(await_task(arg(&args, 0), "catchError")).await;
        match task_outcome(result) {
            Ok(value) => value,
            Err(reason) => callback_result(arg(&args, 1), vec![reason], "catchError").await,
        }
    })
}

pub fn async_finallyDo(args: Vec<V>) -> V {
    task_handle(&args[0], "finallyDo");
    require_callback(&args[1], 0, "finallyDo");
    captured_task(args, |args| async move {
        let outcome = jayess_catch_future(await_task(arg(&args, 0), "finallyDo")).await;
        drop(callback_result(arg(&args, 1), vec![], "finallyDo").await);
        outcome.unwrap_or_else(|panic| std::panic::resume_unwind(panic))
    })
}

pub fn async_retry(args: Vec<V>) -> V {
    require_callback(&args[0], 0, "retry");
    let attempts = number(&args[1]);
    if attempts.fract() != 0.0 || !(1.0..=9_007_199_254_740_991.0).contains(&attempts) {
        fault("retry: expected a positive safe integer attempt count");
    }
    let attempts = attempts as u64;
    captured_task(args, move |args| async move {
        for attempt in 1..=attempts {
            let result = jayess_catch_future(callback_result(arg(&args, 0), vec![], "retry")).await;
            match task_outcome(result) {
                Ok(value) => return value,
                Err(reason) if attempt == attempts => raise(reason),
                Err(_) => {}
            }
        }
        unreachable!("retry has at least one attempt")
    })
}
`;
}
