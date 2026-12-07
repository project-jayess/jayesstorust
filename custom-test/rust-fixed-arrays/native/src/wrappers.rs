use std::borrow::Cow;
use std::rc::Rc;
use std::sync::Arc;

pub fn boxed_labels(labels: &[&Box<str>; 2]) -> [Box<str>; 2] {
    [labels[1].clone(), labels[0].clone()]
}

pub fn cow_labels(labels: [Cow<'static, str>; 2]) -> [Cow<'static, str>; 2] {
    let [first, _] = labels;
    [Cow::Borrowed("終"), first]
}

pub fn shared_rows(rows: Vec<[Arc<str>; 2]>) -> Vec<[Rc<str>; 2]> {
    rows.into_iter()
        .map(|[first, second]| [Rc::from(second.as_ref()), Rc::from(first.as_ref())])
        .collect()
}
