export const cancellationRuntime = `
#[derive(Default)]
pub(crate) struct JayessCancellation {
    reason: std::sync::OnceLock<(std::time::Instant, String)>,
    lock: std::sync::Mutex<()>,
    changed: std::sync::Condvar,
}

impl JayessCancellation {
    fn set(&self, reason: String) {
        let _guard = self.lock.lock().unwrap();
        if self.reason.set((std::time::Instant::now(), reason)).is_ok() {
            self.changed.notify_all();
        }
    }

    fn get(&self) -> Option<&String> {
        self.reason.get().map(|(_, reason)| reason)
    }

    fn reason_before(&self, deadline: Option<std::time::Instant>) -> Option<&str> {
        let (when, reason) = self.reason.get()?;
        deadline.map_or(true, |deadline| *when <= deadline).then_some(reason.as_str())
    }

    fn final_reason(&self, deadline: Option<std::time::Instant>) -> Option<&str> {
        // Serialize the final deadline check with any in-progress cancellation.
        let _guard = self.lock.lock().unwrap();
        self.reason_before(deadline)
    }

    fn wait_until(&self, wake: Option<std::time::Instant>) {
        let guard = self.lock.lock().unwrap();
        let pending = |_: &mut ()| self.reason.get().is_none();
        if let Some(wake) = wake {
            let remaining = wake.saturating_duration_since(std::time::Instant::now());
            drop(self.changed.wait_timeout_while(guard, remaining, pending).unwrap());
        } else {
            drop(self.changed.wait_while(guard, pending).unwrap());
        }
    }
}
`;
