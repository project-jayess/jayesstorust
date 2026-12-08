use std::{rc::Rc, sync::Arc};

mod views;
pub use self::views::{pointer_labels, pointer_rows};

pub fn duplicate(value: Rc<(String, i16)>) -> (Rc<(String, i16)>, Rc<(String, i16)>) {
    (Rc::clone(&value), value)
}

pub fn readings(value: std::sync::Arc<Option<Vec<i16>>>) -> Arc<Option<Vec<i16>>> {
    value
}

pub fn echo(value: Arc<str>) -> Rc<str> {
    Rc::from(value.as_ref())
}

pub fn echo_bytes(value: Rc<[u8]>) -> Arc<[u8]> {
    Arc::from(value.as_ref())
}

pub fn borrowed_pair(value: &Rc<(String, i16)>) -> &Rc<(String, i16)> {
    value
}

pub fn borrowed_bytes(value: Option<&Arc<[u8]>>) -> Option<&Arc<[u8]>> {
    value
}

pub fn buffers(value: Vec<Arc<[u8]>>) -> Vec<Rc<[u8]>> {
    value.iter().map(|buffer| Rc::from(buffer.as_ref())).collect()
}

pub fn boxed_labels(value: &[Option<Box<String>>]) -> Box<[Option<Box<str>>]> {
    value.iter().map(|label| label.as_ref().map(|text| Box::from(text.as_str()))).collect()
}
