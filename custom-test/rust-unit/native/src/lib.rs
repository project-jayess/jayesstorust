use std::collections::BTreeSet;

pub fn round_trip(values: &[()]) -> Vec<()> {
    values.to_vec()
}

pub fn fixed(values: [(); 2]) -> [(); 2] {
    values
}

pub fn distinct(values: BTreeSet<()>) -> BTreeSet<()> {
    values
}
