use std::{
    ffi::{CStr, OsStr},
    path::Path,
    pin::Pin,
    rc::Rc,
    sync::Arc,
};

pub fn label(value: Pin<Box<str>>) -> Pin<Rc<str>> {
    Pin::new(Rc::from(value.as_ref().get_ref()))
}

pub fn scores(value: Pin<Arc<[i16]>>) -> Box<[i16]> {
    Box::from(value.as_ref().get_ref())
}

pub fn heads(rows: Box<[Option<Pin<&[i16]>>]>) -> Vec<i16> {
    rows.iter()
        .flatten()
        .filter_map(|row| row.first().copied())
        .collect()
}

pub fn path_text(value: Pin<Arc<Path>>) -> Box<OsStr> {
    Box::from(value.as_ref().get_ref().as_os_str())
}

pub fn c_label(value: Rc<CStr>) -> Pin<Box<CStr>> {
    Pin::new(Box::from(value.as_ref()))
}
