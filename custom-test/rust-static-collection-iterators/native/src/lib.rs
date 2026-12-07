use std::collections::{btree_map, vec_deque, BTreeMap, VecDeque};
use std::iter::{Cloned, Rev, Take};
use std::sync::OnceLock;

fn scores() -> &'static BTreeMap<&'static str, Option<i64>> {
    static SCORES: OnceLock<BTreeMap<&'static str, Option<i64>>> = OnceLock::new();
    SCORES.get_or_init(|| {
        BTreeMap::from([
            ("a", Some(19)),
            ("b", None),
            ("c", Some(23)),
            ("z", Some(i64::MAX)),
        ])
    })
}

pub fn entries() -> Take<btree_map::Iter<'static, &'static str, Option<i64>>> {
    scores().iter().take(3)
}

pub fn keys() -> btree_map::Keys<'static, &'static str, Option<i64>> {
    scores().keys()
}

pub fn values() -> btree_map::Values<'static, &'static str, Option<i64>> {
    scores().values()
}

pub fn labels() -> Rev<Cloned<vec_deque::Iter<'static, String>>> {
    static LABELS: OnceLock<VecDeque<String>> = OnceLock::new();
    LABELS
        .get_or_init(|| VecDeque::from([String::from("é"), String::from("終")]))
        .iter()
        .cloned()
        .rev()
}
