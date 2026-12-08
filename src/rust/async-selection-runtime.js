import { emitThrow } from "./emit-exceptions.js";

export const asyncSelectionRuntime = `
struct JayessSelectionCandidate<T> {
    identity: *const (),
    readiness: JayessTaskReadiness,
    reserve: Box<dyn FnOnce() -> JayessTaskBody<T>>,
}

fn jayess_selection_candidate<T: 'static, U: 'static>(
    task: std::rc::Rc<std::cell::RefCell<JayessTask<T>>>,
    convert: impl FnOnce(T) -> U + 'static,
    operation: &str,
) -> JayessSelectionCandidate<U> {
    let readiness = task.borrow().selectable_readiness(operation);
    JayessSelectionCandidate {
        identity: std::rc::Rc::as_ptr(&task).cast(),
        readiness,
        reserve: Box::new(move || {
            let body = task.borrow_mut().take_for_settlement().expect("validated selection candidate");
            Box::new(move || convert(body()))
        }),
    }
}

fn jayess_claim_tasks<T>(candidates: Vec<JayessSelectionCandidate<T>>, operation: &str)
    -> (Vec<JayessTaskReadiness>, Vec<JayessTaskBody<T>>) {
    let mut seen = std::collections::HashSet::new();
    if candidates.iter().any(|candidate| !seen.insert(candidate.identity)) {
        ${emitThrow('format!("{operation} requires distinct tasks")')}
    }
    candidates.into_iter().map(|candidate| (candidate.readiness, (candidate.reserve)())).unzip()
}
`;

export const asyncRaceRuntime = `
fn jayess_race<T>(candidates: Vec<JayessSelectionCandidate<T>>) -> T {
    if candidates.is_empty() { ${emitThrow('"async.race requires at least one task"')} }
    let (tasks, mut settlements) = jayess_claim_tasks(candidates, "async.race");
    let settle = settlements.swap_remove(jayess_wait_first(&tasks));
    drop(settlements);
    settle()
}
`;
