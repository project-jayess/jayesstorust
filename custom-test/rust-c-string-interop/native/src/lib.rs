use std::ffi::{CStr, CString};
use std::sync::Arc;

mod collections;
mod maps;
mod sequences;
pub use self::collections::{path_rows, priorities};
pub use self::maps::{mixed_rows, stored_entries};
pub use self::sequences::{os_buffers, path_buffers, reverse_borrowed};

pub fn echo(text: Option<&CStr>) -> Option<&CStr> {
    text
}

pub fn reverse(mut items: Vec<Option<CString>>) -> Vec<Option<CString>> {
    items.reverse();
    items
}

pub fn shared(input: Box<CStr>) -> Arc<CStr> {
    Arc::from(input)
}

pub fn invalid() -> CString {
    CString::new(vec![255]).unwrap()
}
