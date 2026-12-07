use std::ops::{Bound, ControlFlow as Flow};

pub fn echo_flow(value: &Flow<Option<i16>, String>) -> &Flow<Option<i16>, String> {
    value
}

pub fn default_flow() -> core::ops::ControlFlow<String> {
    Flow::Continue(())
}

pub fn echo_text<'a>(value: Flow<&'a str>) -> Flow<&'a str> {
    value
}

pub fn echo_bound(value: Option<Bound<(String, i16)>>) -> Option<Bound<(String, i16)>> {
    value
}

pub fn echo_bounds(values: Vec<Bound<i16>>) -> Vec<Bound<i16>> {
    values
}
