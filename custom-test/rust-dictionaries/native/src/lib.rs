use std::borrow::Cow;
use std::collections::{BTreeMap, HashMap};
use std::rc::Rc;
use std::sync::{Arc, OnceLock};

pub fn recount(input: &BTreeMap<String, i16>) -> HashMap<String, i16> {
    input
        .iter()
        .map(|(key, value)| (key.clone(), value + 23))
        .collect()
}

pub fn borrowed() -> &'static BTreeMap<Arc<str>, Vec<u8>> {
    static DATA: OnceLock<BTreeMap<Arc<str>, Vec<u8>>> = OnceLock::new();
    DATA.get_or_init(|| BTreeMap::from([(Arc::from("é"), vec![19])]))
}

pub fn shared_keys(input: &BTreeMap<Box<str>, i16>) -> HashMap<Rc<str>, i16> {
    input
        .iter()
        .map(|(key, value)| (Rc::from(key.as_ref()), value + 23))
        .collect()
}

pub fn cow_keys(input: &BTreeMap<Cow<'static, str>, i16>) -> BTreeMap<Cow<'static, str>, i16> {
    let mut result = input.clone();
    result.insert(Cow::Borrowed("bonus"), 23);
    result
}

type Scores = HashMap<String, i16, std::hash::RandomState>;

pub fn optional(input: Option<Scores>) -> Scores {
    input.unwrap_or_default()
}

pub fn rows(input: Vec<BTreeMap<String, Option<i16>>>) -> Vec<BTreeMap<String, Option<i16>>> {
    input
}
