use std::{
    cmp::Reverse,
    collections::{BinaryHeap, LinkedList, VecDeque},
};

pub fn rotate(values: &VecDeque<i16>) -> VecDeque<i16> {
    let mut values = values.clone();
    values.rotate_left(1.min(values.len()));
    values
}

pub fn labels(values: LinkedList<Option<String>>) -> LinkedList<Option<String>> {
    values
}

pub fn priorities(values: &BinaryHeap<Option<i16>>) -> &BinaryHeap<Option<i16>> {
    values
}

pub fn min_priorities(values: BinaryHeap<Reverse<Box<i16>>>) -> BinaryHeap<Reverse<Box<i16>>> {
    values
}
