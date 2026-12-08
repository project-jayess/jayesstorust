use std::{ffi::CStr, path::Path, pin::Pin, sync::Arc};

pub fn caption<'a>(input: Pin<&'a (String, i16)>) -> Pin<&'a str> {
    Pin::new(input.get_ref().0.as_str())
}

pub fn sum(input: Pin<&[i16]>) -> i16 {
    input.iter().sum()
}

pub fn c_label(input: Pin<&CStr>) -> Pin<&CStr> {
    input
}

pub fn swap(mut input: Pin<&mut [u8; 2]>) -> Pin<&mut [u8; 2]> {
    input.as_mut().get_mut().swap(0, 1);
    input
}

pub fn two_views(mut output: Pin<&mut [u8]>, input: Pin<&[u8]>) {
    output.as_mut().get_mut().copy_from_slice(input.get_ref());
}

pub fn optional_text(input: Option<&Pin<Arc<str>>>) -> Option<Pin<Arc<str>>> {
    input.cloned()
}

pub fn path_pair(input: [Pin<Box<Path>>; 2]) -> [Pin<Box<Path>>; 2] {
    input
}

pub fn rows(input: Vec<Pin<Box<[i16]>>>) -> Vec<Pin<Box<[i16]>>> {
    input
}

pub fn static_label() -> Pin<&'static str> {
    Pin::new("固定")
}
