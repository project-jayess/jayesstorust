use std::collections::{BTreeSet, BinaryHeap, HashSet, LinkedList, VecDeque};
use std::sync::OnceLock;

mod rows;
pub use self::rows::{flip_rows, static_rows};

pub fn unique(values: BTreeSet<&str>) -> HashSet<&str> {
    values.into_iter().collect()
}

pub fn copy_deque<'a>(values: Option<&VecDeque<Option<&'a str>>>) -> LinkedList<Option<&'a str>> {
    values.into_iter().flatten().copied().collect()
}

pub fn labels() -> &'static BinaryHeap<&'static str> {
    static LABELS: OnceLock<BinaryHeap<&'static str>> = OnceLock::new();
    LABELS.get_or_init(|| BinaryHeap::from(["a", "z"]))
}
