use std::{
    cell::OnceCell,
    sync::{Arc, OnceLock},
};

pub fn score(input: &OnceCell<i16>) -> OnceCell<i16> {
    OnceCell::from(input.get().unwrap() + 23)
}

pub fn shared() -> Arc<OnceLock<Option<String>>> {
    Arc::new(OnceLock::from(Some(String::from("ready"))))
}

pub fn stored_null() -> OnceCell<Option<String>> {
    OnceCell::from(None)
}

pub fn empty() -> OnceLock<String> {
    OnceLock::new()
}
