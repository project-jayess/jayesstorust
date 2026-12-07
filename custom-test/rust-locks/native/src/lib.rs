use std::sync::{Arc, Mutex, RwLock};

pub fn score(input: &Mutex<i16>) -> Mutex<i16> {
    Mutex::new(*input.lock().unwrap() + 23)
}

pub fn shared() -> Arc<RwLock<String>> {
    Arc::new(RwLock::new(String::from("ready")))
}

pub fn busy() -> Arc<RwLock<String>> {
    let lock = Arc::new(RwLock::new(String::from("busy")));
    std::mem::forget(lock.write().unwrap());
    lock
}

pub fn poisoned() -> Mutex<i16> {
    let lock = Mutex::new(0);
    let _ = std::panic::catch_unwind(|| {
        let _guard = lock.lock().unwrap();
        std::panic::resume_unwind(Box::new("poison fixture"));
    });
    lock
}
