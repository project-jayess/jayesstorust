export const asyncSelectionPoll = `
enum JayessSelectionOutcome<T> {
    Scheduled(JayessTaskBody<T>),
    Local(std::thread::Result<T>),
}

impl<T> JayessSelectionOutcome<T> {
    fn settle(self) -> std::thread::Result<T> {
        match self {
            Self::Scheduled(body) => std::panic::catch_unwind(std::panic::AssertUnwindSafe(body)),
            Self::Local(outcome) => outcome,
        }
    }
}

async fn jayess_next_selection<T>(tasks: &mut [Option<JayessSelectionWork<T>>])
    -> (usize, JayessSelectionOutcome<T>) {
    use std::task::Poll;
    std::future::poll_fn(|context| {
        let schedules = tasks.iter().enumerate().filter_map(|(index, task)| match task {
            Some(JayessSelectionWork::Scheduled(schedule, _)) => Some((index, schedule)),
            _ => None,
        });
        if let Some(index) = jayess_first_ready(schedules) {
            let Some(JayessSelectionWork::Scheduled(_, body)) = tasks[index].take() else {
                unreachable!("selected task has known readiness");
            };
            return Poll::Ready((index, JayessSelectionOutcome::Scheduled(body)));
        }
        for (index, task) in tasks.iter_mut().enumerate() {
            match task {
                Some(JayessSelectionWork::Local(future)) => {
                    if let Poll::Ready(result) = future.as_mut().poll(context) {
                        *task = None;
                        return Poll::Ready((index, JayessSelectionOutcome::Local(result)));
                    }
                }
                Some(JayessSelectionWork::Scheduled(schedule, _)) => jayess_suspend_on_readiness(schedule),
                None => {}
            }
        }
        Poll::Pending
    }).await
}
`;
