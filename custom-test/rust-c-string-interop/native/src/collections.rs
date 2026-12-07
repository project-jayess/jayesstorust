use std::collections::{BTreeSet, BinaryHeap, VecDeque};
use std::ffi::CStr;
use std::path::PathBuf;

pub fn priorities<'a>(items: Option<&BTreeSet<&'a CStr>>) -> BinaryHeap<&'a CStr> {
    items.into_iter().flatten().copied().collect()
}

pub fn path_rows(
    rows: Box<[Option<VecDeque<Option<&PathBuf>>>]>,
) -> Vec<Option<VecDeque<Option<&PathBuf>>>> {
    rows.into_vec()
}
