use std::sync::atomic::{AtomicUsize, Ordering};

static EXPANSIONS: AtomicUsize = AtomicUsize::new(0);
static LEFT: [i16; 1] = [19];
static RIGHT: [i16; 1] = [23];

pub fn flattened() -> std::iter::Flatten<std::vec::IntoIter<Vec<i16>>> {
    vec![vec![19], vec![], vec![23]].into_iter().flatten()
}

type Row = [i16; 2];
type Expanded = std::iter::FlatMap<std::array::IntoIter<i16, 2>, Row, fn(i16) -> Row>;

pub fn expanded() -> Expanded {
    EXPANSIONS.store(0, Ordering::Relaxed);
    [19, 23].into_iter().flat_map(expand as fn(i16) -> Row)
}

fn expand(value: i16) -> Row {
    EXPANSIONS.fetch_add(1, Ordering::Relaxed);
    [value, 0]
}

pub fn expansions() -> usize {
    EXPANSIONS.load(Ordering::Relaxed)
}

pub fn borrowed_rows() -> std::iter::Flatten<std::array::IntoIter<&'static [i16], 3>> {
    let rows: [&'static [i16]; 3] = [&LEFT, &[], &RIGHT];
    rows.into_iter().flatten()
}
