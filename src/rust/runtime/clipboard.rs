use jayess_arboard::{Clipboard, Error};
use std::cell::RefCell;

thread_local! {
    // Some desktop sessions require the process to retain clipboard ownership.
    static HOST: RefCell<Option<Clipboard>> = const { RefCell::new(None) };
}

fn with_clipboard<T>(action: impl FnOnce(&mut Clipboard) -> Result<T, Error>) -> Result<T, String> {
    HOST.with(|host| {
        let mut host = host.borrow_mut();
        if host.is_none() {
            *host = Some(Clipboard::new().map_err(|error| error.to_string())?);
        }
        action(host.as_mut().unwrap()).map_err(|error| error.to_string())
    })
}

pub(crate) fn read_text() -> Result<Option<String>, String> {
    with_clipboard(|clipboard| match clipboard.get_text() {
        Ok(text) => Ok(Some(text)),
        Err(Error::ContentNotAvailable) => Ok(None),
        Err(error) => Err(error),
    })
}

pub(crate) fn write_text(text: &str) -> Result<(), String> {
    if text.contains('\0') {
        return Err("clipboard text cannot contain a null character".into());
    }
    with_clipboard(|clipboard| clipboard.set_text(text))
}

pub(crate) fn clear() -> Result<(), String> {
    with_clipboard(Clipboard::clear)
}
