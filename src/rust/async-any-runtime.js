export const asyncAnyRuntime = `
async fn jayess_any<T, E>(
    candidates: Vec<JayessSelectionCandidate<T>>,
    rejection: impl Fn(Box<dyn std::any::Any + Send>) -> E,
    reject_all: impl FnOnce(Vec<E>) -> T,
) -> T {
    let mut tasks = jayess_claim_tasks(candidates, "async.any");
    let mut reasons = std::iter::repeat_with(|| None).take(tasks.len()).collect::<Vec<_>>();
    for _ in 0..tasks.len() {
        let (position, outcome) = jayess_next_selection(&mut tasks).await;
        match outcome.settle() {
            Ok(value) => return value,
            Err(payload) => reasons[position] = Some(rejection(payload)),
        }
    }
    reject_all(reasons.into_iter().map(|reason| reason.expect("settled input")).collect())
}
`;
