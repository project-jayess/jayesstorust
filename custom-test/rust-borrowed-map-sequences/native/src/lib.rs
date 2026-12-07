use std::collections::{BTreeMap, HashMap};

type Row<'a> = BTreeMap<&'a str, i16>;

pub fn increment<'a>(mut values: Vec<Option<Row<'a>>>) -> Box<[Option<Row<'a>>]> {
    for row in values.iter_mut().flatten() {
        for value in row.values_mut() {
            *value += 1;
        }
    }
    values.into_boxed_slice()
}

pub fn total(values: Option<&[HashMap<&str, i16>]>) -> i16 {
    values.into_iter().flatten().filter_map(|row| row.get("終")).copied().sum()
}

pub fn labels() -> Vec<Row<'static>> {
    vec![BTreeMap::from([("é", 42)])]
}
