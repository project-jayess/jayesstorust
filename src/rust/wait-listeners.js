export const waitListenersRuntime = `
type JayessWakeSender = std::sync::Arc<std::sync::mpsc::Sender<()>>;
type JayessWakeListener = std::sync::Weak<std::sync::mpsc::Sender<()>>;

#[derive(Default)]
struct JayessWaitListeners(std::sync::Mutex<Vec<JayessWakeListener>>);

struct JayessWaitRegistration<'a> {
    listeners: &'a JayessWaitListeners,
    listener: JayessWakeListener,
}

impl Drop for JayessWaitRegistration<'_> {
    fn drop(&mut self) {
        self.listeners.0.lock().unwrap().retain(|listener| !listener.ptr_eq(&self.listener));
    }
}

impl JayessWaitListeners {
    fn subscribe(&self, notify: &JayessWakeSender) -> JayessWaitRegistration<'_> {
        let listener = std::sync::Arc::downgrade(notify);
        self.0.lock().unwrap().push(listener.clone());
        JayessWaitRegistration { listeners: self, listener }
    }

    fn wake(&self) {
        let listeners = std::mem::take(&mut *self.0.lock().unwrap());
        for listener in listeners.into_iter().filter_map(|listener| listener.upgrade()) {
            let _ = listener.send(());
        }
    }
}
`;
