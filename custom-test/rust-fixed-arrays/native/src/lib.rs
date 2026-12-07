pub const WIDTH: usize = (BASE_WIDTH + 3) / 2;
const BASE_WIDTH: usize = 1;

pub fn reverse(labels: [&str; WIDTH]) -> [&str; crate::WIDTH] {
    [labels[1], labels[0]]
}

pub fn pair(values: [f64; 2], present: bool) -> Option<[f64; 2]> {
    present.then_some(values)
}

pub fn totals(pair: (Option<[f64; 2]>, [bool; 1])) -> Result<[f64; 2], String> {
    match pair {
        (Some([a, b]), [true]) => Ok([a + b, b]),
        _ => Err(String::from("missing totals")),
    }
}

pub fn empty(input: [String; 0]) -> [String; 0] {
    input
}

type Row<T, const N: usize> = Option<(T, [u8; N])>;
type Rows<T, const N: usize> = [Row<T, N>; 2_usize];

pub fn optional_rows(input: &Rows<i16, WIDTH>) -> crate::Rows<i16, { (WIDTH + 2) / 2 }> {
    [input[1].map(|(value, bytes)| (value + 23, bytes)), input[0]]
}

pub use self::{optional_rows as rows, reverse as reverse_labels};

#[path = "helpers/layout.rs"]
mod layout;
use self::layout as shared_layout;

#[path = "helpers/scoring.rs"]
mod scoring;
use self::scoring as score_api;
pub use crate::{
    reverse_labels as ordered_labels,
    score_api::*,
};

mod wrappers;
pub use self::wrappers::{boxed_labels, cow_labels, shared_rows};
