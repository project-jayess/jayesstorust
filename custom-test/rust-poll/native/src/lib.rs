use std::sync::OnceLock;
use std::task::Poll;

pub fn message(value: Poll<Option<String>>) -> Poll<Option<String>> {
    value
}

pub fn borrowed() -> &'static Poll<String> {
    static VALUE: OnceLock<Poll<String>> = OnceLock::new();
    VALUE.get_or_init(|| Poll::Ready("saved".into()))
}

pub fn borrowed_text(value: &Poll<&str>) -> i16 {
    match value {
        Poll::Ready("ready") => 42,
        _ => 0,
    }
}

pub fn nested(value: Option<(Poll<i16>, bool)>) -> i16 {
    match value {
        Some((Poll::Ready(value), true)) => value,
        Some((Poll::Pending, true)) => 1,
        _ => 0,
    }
}

pub fn rows(values: Vec<Poll<Option<i16>>>) -> Vec<Poll<Option<i16>>> {
    values
}
