export const taskReadinessTypes = `
#[derive(Clone)]
enum JayessTaskReadiness {
    Worker(std::sync::Arc<JayessWorkerReadiness>),
    At { when: std::time::Instant, dispatch: Option<fn(std::time::Instant)> },
}
`;

export const taskReadinessRuntime = `
impl JayessTaskReadiness {
    fn subscribe(&self, notify: &JayessWakeSender) -> Option<JayessWaitRegistration<'_>> {
        match self {
            Self::Worker(worker) => Some(worker.listeners.subscribe(notify)),
            Self::At { .. } => None,
        }
    }

    fn deadline(&self) -> Option<std::time::Instant> {
        match self {
            Self::Worker(_) => None,
            Self::At { when, .. } => Some(*when),
        }
    }

    fn completion(&self) -> Option<(std::time::Instant, u64)> {
        match self {
            Self::Worker(worker) => worker.completion(),
            Self::At { when, .. } => Some((*when, u64::MAX)),
        }
    }
}

fn jayess_first_ready<'a>(tasks: impl IntoIterator<Item = (usize, &'a JayessTaskReadiness)>) -> Option<usize> {
    // Workers publish under this lock. Sample their completion order and timer deadlines together.
    let _publishing = JAYESS_WORKER_ORDER.lock().unwrap();
    let now = std::time::Instant::now();
    tasks.into_iter().filter_map(|(index, task)| {
        task.completion().filter(|(when, _)| *when <= now).map(|key| (key, index))
    }).min().map(|(_, index)| index)
}

fn jayess_wait_first(tasks: &[JayessTaskReadiness]) -> usize {
    let (notify, receiver) = std::sync::mpsc::channel();
    let notify = std::sync::Arc::new(notify);
    let _subscriptions: Vec<_> = tasks.iter().filter_map(|task| task.subscribe(&notify)).collect();
    let deadline = tasks.iter().filter_map(JayessTaskReadiness::deadline).min();
    loop {
        if let Some(index) = jayess_first_ready(tasks.iter().enumerate()) { return index; }
        let _ = jayess_receive_scheduled(&receiver, deadline);
    }
}
`;
