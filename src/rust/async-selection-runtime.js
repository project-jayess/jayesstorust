import { emitThrow } from "./emit-exceptions.js";

export const asyncSelectionRuntime = `
struct JayessSelectionCandidate<T> {
    identity: *const (),
    reserve: Box<dyn FnOnce() -> JayessSelectionWork<T>>,
}

enum JayessSelectionWork<T> {
    Scheduled(JayessTaskReadiness, JayessTaskBody<T>),
    Local(JayessFuture<'static, std::thread::Result<T>>),
}

fn jayess_selection_candidate<T: 'static, U: 'static>(
    task: std::rc::Rc<std::cell::RefCell<JayessTask<T>>>,
    convert: impl FnOnce(T) -> U + 'static,
    operation: &str,
) -> JayessSelectionCandidate<U> {
    task.borrow().check_selectable(operation);
    JayessSelectionCandidate {
        identity: std::rc::Rc::as_ptr(&task).cast(),
        reserve: Box::new(move || {
            let (work, readiness) = task.borrow_mut().take_selectable();
            match work {
                JayessTaskWork::Blocking(body) => {
                    let schedule = readiness.expect("validated selection readiness");
                    JayessSelectionWork::Scheduled(schedule, Box::new(move || convert(body())))
                }
                JayessTaskWork::Local(future, _) => JayessSelectionWork::Local(Box::pin(
                    jayess_catch_future(async move { convert(future.await) }),
                )),
            }
        }),
    }
}

fn jayess_claim_tasks<T>(candidates: Vec<JayessSelectionCandidate<T>>, operation: &str)
    -> Vec<Option<JayessSelectionWork<T>>> {
    let mut seen = std::collections::HashSet::new();
    if candidates.iter().any(|candidate| !seen.insert(candidate.identity)) {
        ${emitThrow('format!("{operation} requires distinct tasks")')}
    }
    candidates.into_iter().map(|candidate| Some((candidate.reserve)())).collect()
}
`;

export const asyncRaceRuntime = `
async fn jayess_race<T>(candidates: Vec<JayessSelectionCandidate<T>>) -> T {
    if candidates.is_empty() { ${emitThrow('"async.race requires at least one task"')} }
    let mut tasks = jayess_claim_tasks(candidates, "async.race");
    let (_, outcome) = jayess_next_selection(&mut tasks).await;
    drop(tasks);
    match outcome.settle() {
        Ok(value) => value,
        Err(payload) => std::panic::resume_unwind(payload),
    }
}
`;
