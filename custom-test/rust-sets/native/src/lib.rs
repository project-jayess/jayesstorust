use std::borrow::Cow;
use std::collections::{BTreeSet, HashSet};
use std::rc::Rc;
use std::sync::{Arc, OnceLock};

pub fn sorted(input: &HashSet<i16, ::std::collections::hash_map::RandomState>) -> BTreeSet<i16> {
    input.iter().copied().collect()
}

pub fn labels() -> &'static HashSet<Option<String>, std::hash::RandomState> {
    static LABELS: OnceLock<HashSet<Option<String>>> = OnceLock::new();
    LABELS.get_or_init(|| HashSet::from([Some("é".into()), None, Some("a".into())]))
}

pub fn rows(input: Vec<HashSet<(String, bool)>>) -> Vec<HashSet<(String, bool)>> {
    input
}

pub fn unique_lists(input: &HashSet<Vec<i16>>) -> &HashSet<Vec<i16>> {
    input
}

pub fn unique_cow_lists(input: HashSet<Cow<'static, [i16]>>) -> HashSet<Cow<'static, [i16]>> {
    input
}

pub fn unique_buffers(input: &HashSet<Arc<[u8]>>) -> &HashSet<Arc<[u8]>> {
    input
}

pub fn unique_labels(input: BTreeSet<Rc<str>>) -> BTreeSet<Rc<str>> {
    input
}
