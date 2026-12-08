export const asyncAnyRuntime = `
fn jayess_any<T, E>(
    candidates: Vec<JayessSelectionCandidate<T>>,
    rejection: impl Fn(Box<dyn std::any::Any + Send>) -> E,
    reject_all: impl FnOnce(Vec<E>) -> T,
) -> T {
    let (mut tasks, settlements) = jayess_claim_tasks(candidates, "async.any");
    let mut reasons = std::iter::repeat_with(|| None).take(tasks.len()).collect::<Vec<_>>();
    let mut pending = settlements.into_iter().enumerate().collect::<Vec<_>>();
    while !pending.is_empty() {
        let ready = jayess_wait_first(&tasks);
        tasks.swap_remove(ready);
        let (position, settle) = pending.swap_remove(ready);
        match std::panic::catch_unwind(std::panic::AssertUnwindSafe(settle)) {
            Ok(value) => return value,
            Err(payload) => reasons[position] = Some(rejection(payload)),
        }
    }
    reject_all(reasons.into_iter().map(|reason| reason.expect("settled input")).collect())
}
`;
