export const workerReadinessTypes = `
#[derive(Default)]
struct JayessWorkerReadiness {
    completion: std::sync::Mutex<Option<(std::time::Instant, u64)>>,
    listeners: JayessWaitListeners,
}
`;

export const workerReadinessRuntime = `
static JAYESS_WORKER_ORDER: std::sync::Mutex<u64> = std::sync::Mutex::new(0);

impl JayessWorkerReadiness {
    fn completion(&self) -> Option<(std::time::Instant, u64)> {
        *self.completion.lock().unwrap()
    }
}

struct JayessWorkerCompletion(std::sync::Arc<JayessWorkerReadiness>);

impl Drop for JayessWorkerCompletion {
    fn drop(&mut self) {
        {
            let mut next_order = JAYESS_WORKER_ORDER.lock().unwrap();
            let mut completion = self.0.completion.lock().unwrap();
            *completion = Some((std::time::Instant::now(), *next_order));
            *next_order += 1;
        }
        self.0.listeners.wake();
    }
}

`;
