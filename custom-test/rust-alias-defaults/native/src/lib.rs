mod config {
    type Cell = i16;
    const WIDTH: usize = 1;
    pub(super) type Lane<T = Cell, const N: usize = { WIDTH + 1 }> = [T; N];
    pub(super) type WithTail<T = i16, U = Vec<T>> = (T, U);
    pub(super) type View<'a, T = str> = &'a T;
}

type Cell = bool;
const WIDTH: usize = 3;

pub fn default_row(values: config::Lane) -> i16 {
    values[0] + values[1]
}

pub fn override_row(values: config::Lane<Cell, { WIDTH }>) -> bool {
    values[0] && !values[1] && values[2]
}

pub fn duplicate(values: config::WithTail<i16>) -> config::WithTail<i16> {
    values
}

pub fn label(value: config::View<String>) -> config::View<String> {
    value
}
