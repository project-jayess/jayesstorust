use std::{pin::Pin, rc::Rc, sync::Arc};

pub fn round_trip(value: std::pin::Pin<Box<[i16; 2]>>) -> Box<[i16; 2]> {
    Box::new(*value.as_ref().get_ref())
}

pub fn label(value: Rc<String>) -> Pin<Rc<String>> {
    Pin::new(value)
}

pub fn allow_empty(value: Pin<Arc<Option<i16>>>) -> Arc<Option<i16>> {
    Arc::new(*value.as_ref().get_ref())
}

pub fn borrowed(value: Box<&str>) -> Pin<Box<&str>> {
    Box::into_pin(value)
}

pub fn rows(values: Vec<Pin<Arc<i16>>>) -> Vec<Pin<Arc<i16>>> {
    values
}

pub fn by_reference(value: Pin<&i16>) -> i16 {
    *value
}

pub fn nested_presence(value: Option<Box<Option<i16>>>) -> i16 {
    value.and_then(|inner| *inner).unwrap_or_default()
}
