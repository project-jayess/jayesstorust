use std::collections::{BTreeSet, BinaryHeap, HashSet, VecDeque};

pub fn flip_rows<'a>(
    rows: Option<&[Option<VecDeque<Option<&'a str>>>]>,
) -> Vec<Option<BinaryHeap<Option<&'a str>>>> {
    rows.into_iter()
        .flatten()
        .map(|row| row.as_ref().map(|row| row.iter().copied().collect()))
        .collect()
}

pub fn static_rows(rows: Box<[HashSet<&str>]>) -> Vec<BTreeSet<&'static str>> {
    rows.iter()
        .map(|row| {
            if row.len() == 1 {
                BTreeSet::from(["é"])
            } else {
                BTreeSet::new()
            }
        })
        .collect()
}
