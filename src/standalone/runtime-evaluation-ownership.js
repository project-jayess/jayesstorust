export function runtimeEvaluationOwnership() {
  return `
fn evaluated_owner(outcome: std::thread::Result<V>, observed: bool) -> V {
    match outcome {
        Ok(value) => if observed { value.observed() } else { value },
        Err(payload) => match caught(payload) {
            Ok(value) => raise(value.observed()),
            Err(payload) => std::panic::resume_unwind(payload),
        },
    }
}

fn evaluate_call(body: impl FnOnce() -> V, observed: bool) -> V {
    if active_cursor().is_none() { return body(); }
    let outcome = {
        let _scope = ObservationGuard::enter(ObservationScope::new(false));
        std::panic::catch_unwind(std::panic::AssertUnwindSafe(body))
    };
    evaluated_owner(outcome, observed)
}

pub fn scoped_call(body: impl FnOnce() -> V) -> V { evaluate_call(body, true) }

pub fn scoped_binding(body: impl FnOnce() -> V) -> V { evaluate_call(body, false) }

pub async fn scoped_future(body: impl std::future::Future<Output = V>, observed: bool) -> V {
    if active_cursor().is_none() { return body.await; }
    let owners = ObservationScope::new(observations_may_suspend());
    let outcome = {
        let mut body = std::pin::pin!(jayess_catch_future(body));
        std::future::poll_fn(|context| {
            let _scope = ObservationGuard::enter(owners.clone());
            std::future::Future::poll(body.as_mut(), context)
        }).await
    };
    drop(owners);
    evaluated_owner(outcome, observed)
}
`;
}
