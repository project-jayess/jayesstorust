use std::ffi::{CStr, OsString};
use std::path::PathBuf;

pub fn reverse_borrowed<'a>(items: Option<&[Option<&'a CStr>]>) -> Box<[Option<&'a CStr>]> {
    items.into_iter().flatten().rev().copied().collect()
}

pub fn os_buffers(items: Vec<&OsString>) -> Vec<&OsString> {
    items
}

pub fn path_buffers(items: Box<[&PathBuf]>) -> Vec<&PathBuf> {
    items.into_vec()
}
