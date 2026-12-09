use std::collections::{BTreeMap, HashMap};

type Key = (i16, bool);
type Labels<'a> = HashMap<i16, &'a str>;

pub fn ordered(values: BTreeMap<Key, i16>) -> BTreeMap<Key, i16> {
    values
}

pub fn labels<'a>(values: &'a Labels<'a>) -> &'a Labels<'a> {
    values
}
