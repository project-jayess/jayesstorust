extern crate alloc;

use alloc::{boxed::Box as Heap, string::String as Text};
use ::core::option::Option as Maybe;
use std::{collections as tables, io as outcome};

type Scores = tables::BTreeMap<Heap<str>, i16>;

pub fn total(values: &Scores) -> outcome::Result<i16> {
    Ok(values.values().sum())
}

pub fn label(value: Maybe<Heap<Text>>) -> Maybe<Heap<Text>> {
    value
}
