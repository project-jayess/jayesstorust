use std::rc::Rc;

pub fn state(value: Option<Option<i16>>) -> i16 {
    match value {
        None => 0,
        Some(None) => 1,
        Some(Some(value)) => value,
    }
}

pub fn word(value: Option<Option<&str>>) -> Option<Option<String>> {
    value.map(|option| option.map(str::to_owned))
}

pub fn unit_pair(value: Option<(Option<()>, Option<()>)>) -> Option<(Option<()>, Option<()>)> {
    value.map(|(left, right)| (right, left))
}

pub fn rows() -> &'static [Option<Option<i16>>] {
    &[None, Some(None), Some(Some(19)), Some(Some(23))]
}

pub fn check_rows(values: &[Option<Option<i16>>]) -> bool {
    values == rows()
}

pub fn wrapped(value: Option<Box<Option<i16>>>) -> Option<Rc<Option<i16>>> {
    value.map(|payload| Rc::new(*payload))
}

pub fn shared_rows(values: Vec<Option<Rc<Option<i16>>>>) -> Vec<Option<Rc<Option<i16>>>> {
    values
}

pub fn polled(value: Option<std::task::Poll<i16>>) -> i16 {
    match value {
        None => 0,
        Some(std::task::Poll::Pending) => 1,
        Some(std::task::Poll::Ready(value)) => value,
    }
}
