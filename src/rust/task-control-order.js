export const taskControlOrder = `
type JayessControlToken = std::sync::Arc<JayessCancellation>;

enum JayessTaskOutcome<'a> {
    Completed,
    Cancelled(&'a str),
    TimedOut,
}

fn jayess_task_outcome<'a>(
    now: std::time::Instant,
    completed: Option<std::time::Instant>,
    deadline: Option<std::time::Instant>,
    token: Option<&'a JayessControlToken>,
) -> Option<JayessTaskOutcome<'a>> {
    use JayessTaskOutcome::*;
    let cancelled = token.and_then(|token| token.cancelled_at())
        .map(|(when, reason)| ((when, 0), Cancelled(reason)));
    let finished = completed.map(|when| ((when, 1), Completed));
    let expired = deadline.map(|when| ((when, 2), TimedOut));
    [cancelled, finished, expired].into_iter().flatten().filter(|((when, _), _)| *when <= now)
        .min_by_key(|(key, _)| *key).map(|(_, outcome)| outcome)
}
`;
